#!/usr/bin/env node
/**
 * Imports every table of the local crm.sqlite database into the Supabase
 * Postgres database — the complete structured dataset (users, clients,
 * companies, contacts, tasks, meetings, notifications, activity, proposals,
 * sheets sync, automations, form config, ...).
 *
 * Usage:
 *   npm run db:import              # wipe Supabase CRM tables + import all rows
 *   node scripts/import-sqlite-to-supabase.mjs --keep   # append without wiping
 *   node scripts/import-sqlite-to-supabase.mjs --db path/to/other.sqlite
 *
 * Design notes:
 *   - SQLite integer ids are mapped to deterministic UUIDs so every foreign
 *     key survives the move:
 *       users   -> b0000000-…-<id>,  leads(clients) -> c0000000-…-<id>,
 *       companies -> d…, contacts -> e…, meetings -> f…, notifications -> 1…,
 *       email_workflows -> 2…, automation_rules -> 3… (hex-safe prefixes)
 *   - Each SQLite user gets an auth.users row (same UUID, bcrypt password
 *     hash preserved) so NOT NULL FKs like meetings.created_by resolve and
 *     future Supabase Auth sign-ins keep working.
 *   - Runs inside a single transaction: all-or-nothing.
 */
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import pg from 'pg';
import initSqlJs from 'sql.js';

dotenv.config({ path: path.join(process.cwd(), '.env') });

const url =
  process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL || process.env.PG_URL;
if (!url) {
  console.error('Missing SUPABASE_DATABASE_URL in .env (see .env.example).');
  process.exit(2);
}

// pg parses `sslmode` from the URL, which would override the explicit
// `ssl: { rejectUnauthorized: false }` below (needed for the Supabase
// pooler's certificate chain) — so strip it; TLS stays on via `ssl`.
const [urlBase, urlQuery = ''] = url.split('?');
const keptParams = urlQuery.split('&').filter((p) => p && !p.startsWith('sslmode='));
const dbUrl = keptParams.length ? `${urlBase}?${keptParams.join('&')}` : urlBase;

const KEEP = process.argv.includes('--keep');
const dbArgIdx = process.argv.indexOf('--db');
const SQLITE_PATH =
  dbArgIdx !== -1 && process.argv[dbArgIdx + 1]
    ? process.argv[dbArgIdx + 1]
    : path.join(process.cwd(), 'crm.sqlite');

/** Deterministic UUID (version 4-shaped) from a table prefix + sqlite id. */
const fixed = (prefix, id) =>
  `${prefix}0000000-0000-4000-8000-${String(id).padStart(12, '0')}`;

/** null/undefined/'' -> null (for date & timestamp columns). */
const d = (v) => (v === null || v === undefined || v === '' ? null : v);
/** SQLite 0/1 -> boolean. */
const b = (v) => v === null || v === undefined ? null : Boolean(v);
/** Generic passthrough that normalizes undefined. */
const t = (v) => (v === undefined ? null : v);

/** Bulk insert with positional parameters, chunked to keep queries small. */
async function insertRows(client, table, cols, rows) {
  if (!rows.length) return 0;
  const quoted = cols.map((c) => `"${c}"`).join(', ');
  const CHUNK = 200;
  let total = 0;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const params = [];
    const tuples = chunk.map(
      (r) =>
        '(' +
        r
          .map((v) => {
            params.push(v === undefined ? null : v);
            return `$${params.length}`;
          })
          .join(', ') +
        ')'
    );
    const res = await client.query(
      `INSERT INTO ${table} (${quoted}) VALUES ${tuples.join(', ')}`,
      params
    );
    total += res.rowCount;
  }
  return total;
}

/** SQLite table -> rows (as objects); [] when the table does not exist. */
function readSqlite(db, table) {
  try {
    const stmt = db.prepare(`SELECT * FROM "${table}"`);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  } catch {
    return [];
  }
}

async function main() {
  if (!fs.existsSync(SQLITE_PATH)) {
    console.error(`SQLite database not found: ${SQLITE_PATH}`);
    process.exit(2);
  }

  const SQL = await initSqlJs();
  const sq = new SQL.Database(fs.readFileSync(SQLITE_PATH));
  console.log(`Loaded ${SQLITE_PATH}`);

  const src = {
    users: readSqlite(sq, 'users'),
    leads: readSqlite(sq, 'leads'),
    companies: readSqlite(sq, 'companies'),
    contacts: readSqlite(sq, 'contacts'),
    tasks: readSqlite(sq, 'tasks'),
    activity_log: readSqlite(sq, 'activity_log'),
    notifications: readSqlite(sq, 'notifications'),
    meetings: readSqlite(sq, 'meetings'),
    meeting_participants: readSqlite(sq, 'meeting_participants'),
    meeting_reminders: readSqlite(sq, 'meeting_reminders'),
    lead_co_assignments: readSqlite(sq, 'lead_co_assignments'),
    assignment_rules: readSqlite(sq, 'assignment_rules'),
    email_workflows: readSqlite(sq, 'email_workflows'),
    email_logs: readSqlite(sq, 'email_logs'),
    proposals: readSqlite(sq, 'proposals'),
    lead_suppressions: readSqlite(sq, 'lead_suppressions'),
    sheets_sync_config: readSqlite(sq, 'sheets_sync_config'),
    sheets_sync_logs: readSqlite(sq, 'sheets_sync_logs'),
    sheets_buffer: readSqlite(sq, 'sheets_buffer'),
    automation_rules: readSqlite(sq, 'automation_rules'),
    automation_logs: readSqlite(sq, 'automation_logs'),
    client_form_fields: readSqlite(sq, 'client_form_fields'),
    website_checklist: readSqlite(sq, 'website_checklist'),
    website_type_assignments: readSqlite(sq, 'website_type_assignments'),
    lead_requirements: readSqlite(sq, 'lead_requirements'),
  };

  // public.users has a case-insensitive unique email; SQLite's UNIQUE is
  // case-sensitive. Fail early with a clear message if that assumption broke.
  const seen = new Map();
  for (const u of src.users) {
    const k = String(u.email).toLowerCase();
    if (seen.has(k)) {
      console.error(
        `Duplicate email (case-insensitive) in SQLite users: ${u.email} ` +
          `(ids ${seen.get(k)} and ${u.id}). Fix crm.sqlite before importing.`
      );
      process.exit(1);
    }
    seen.set(k, u.id);
  }

  // UUID crosswalks: sqlite integer id -> supabase uuid
  const userUuid = Object.fromEntries(src.users.map((u) => [u.id, fixed('b', u.id)]));
  const leadUuid = Object.fromEntries(src.leads.map((l) => [l.id, fixed('c', l.id)]));
  const companyUuid = Object.fromEntries(src.companies.map((c) => [c.id, fixed('d', c.id)]));
  const contactUuid = Object.fromEntries(src.contacts.map((c) => [c.id, fixed('e', c.id)]));
  const meetingUuid = Object.fromEntries(src.meetings.map((m) => [m.id, fixed('f', m.id)]));
  const notifUuid = Object.fromEntries(src.notifications.map((n) => [n.id, fixed('1', n.id)]));
  const workflowUuid = Object.fromEntries(
    src.email_workflows.map((w) => [w.id, fixed('2', w.id)])
  );

  const client = new pg.Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  });
  await client.connect();
  console.log('Connected to Supabase Postgres.');

  try {
    await client.query('BEGIN');

    if (!KEEP) {
      // Child -> parent order doesn't matter: CASCADE handles the graph.
      await client.query(`
        TRUNCATE TABLE meeting_reminders, meeting_participants, meetings,
                 notifications, activity_log, tasks, lead_requirements,
                 lead_co_assignments, lead_suppressions, automation_logs,
                 email_logs, proposals, clients, contacts, companies,
                 assignment_rules, email_workflows, sheets_buffer,
                 sheets_sync_logs, automation_rules, client_form_fields,
                 website_type_assignments, website_checklist,
                 sheets_sync_config, users
        RESTART IDENTITY CASCADE
      `);
      // Auth identities created by earlier imports (b…) or by the migration's
      // bootstrap (a…); both are re-created below from the SQLite source of truth.
      await client.query(
        `DELETE FROM auth.users WHERE id::text LIKE 'a0000000-%' OR id::text LIKE 'b0000000-%'`
      );
      console.log('Cleared existing CRM data in Supabase.');
    }

    // ------------------------------------------------------------- users
    await insertRows(
      client,
      'auth.users',
      ['id', 'instance_id', 'aud', 'role', 'email', 'encrypted_password',
       'email_confirmed_at', 'raw_app_meta_data', 'raw_user_meta_data',
       'created_at', 'updated_at'],
      src.users.map((u) => [
        userUuid[u.id], '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', u.email, u.password_hash,
        d(u.created_at), '{"provider":"email","providers":["email"]}',
        JSON.stringify({ name: u.name }), d(u.created_at), d(u.created_at),
      ])
    );
    await insertRows(
      client,
      'public.users',
      ['id', 'auth_user_id', 'name', 'email', 'role', 'is_active',
       'password_hash', 'created_at', 'updated_at'],
      src.users.map((u) => [
        userUuid[u.id], userUuid[u.id], u.name, u.email, u.role, true,
        u.password_hash, d(u.created_at), d(u.created_at),
      ])
    );
    console.log(`Imported ${src.users.length} users (staff directory + auth).`);

    // ---------------------------------------------------------- companies
    await insertRows(
      client,
      'public.companies',
      ['id', 'name', 'domain', 'industry', 'size', 'created_at'],
      src.companies.map((c) => [
        fixed('d', c.id), c.name, t(c.domain), t(c.industry), t(c.size), d(c.created_at),
      ])
    );
    console.log(`Imported ${src.companies.length} companies.`);

    // ---------------------------------------------------------- contacts
    await insertRows(
      client,
      'public.contacts',
      ['id', 'company_id', 'name', 'email', 'phone', 'role_title', 'tags',
       'notes', 'created_at'],
      src.contacts.map((c) => [
        fixed('e', c.id), c.company_id != null ? companyUuid[c.company_id] || null : null,
        c.name, c.email, t(c.phone), t(c.role_title), t(c.tags), t(c.notes),
        d(c.created_at),
      ])
    );
    console.log(`Imported ${src.contacts.length} contacts.`);

    // ------------------------------------------- clients (sqlite: leads)
    await insertRows(
      client,
      'public.clients',
      ['id', 'name', 'email', 'phone', 'company', 'message', 'region',
       'source', 'status', 'priority', 'estimated_value', 'probability',
       'expected_close_date', 'assigned_to', 'company_id', 'contact_id',
       'ai_score', 'risk_level', 'risk_reasons', 'timeline_summary',
       'handoff_packet', 'custom_values', 'deleted_at', 'created_at', 'updated_at'],
      src.leads.map((l) => [
        fixed('c', l.id), l.name, l.email, l.phone, t(l.company), t(l.message),
        l.region, t(l.source) || 'Website Form', l.status, t(l.priority) || 'Medium',
        l.estimated_value, l.probability, d(l.expected_close_date),
        l.assigned_to != null ? userUuid[l.assigned_to] || null : null,
        l.company_id != null ? companyUuid[l.company_id] || null : null,
        l.contact_id != null ? contactUuid[l.contact_id] || null : null,
        l.ai_score, t(l.risk_level), t(l.risk_reasons), t(l.timeline_summary),
        t(l.handoff_packet), null, d(l.deleted_at), d(l.created_at), d(l.updated_at),
      ])
    );
    console.log(`Imported ${src.leads.length} clients (from SQLite "leads").`);

    // ----------------------------------------------------------- meetings
    await insertRows(
      client,
      'public.meetings',
      ['id', 'lead_id', 'title', 'purpose', 'notes', 'location', 'meeting_date',
       'start_time', 'end_time', 'status', 'cancellation_reason',
       'reminder_offset_minutes', 'created_by', 'cancelled_by',
       'created_at', 'updated_at'],
      src.meetings.map((m) => [
        fixed('f', m.id), m.lead_id != null ? leadUuid[m.lead_id] || null : null,
        m.title, t(m.purpose), t(m.notes), t(m.location), m.meeting_date,
        m.start_time, d(m.end_time), m.status, t(m.cancellation_reason),
        m.reminder_offset_minutes, userUuid[m.created_by],
        m.cancelled_by != null ? userUuid[m.cancelled_by] || null : null,
        d(m.created_at), d(m.updated_at),
      ])
    );

    await insertRows(
      client,
      'public.meeting_participants',
      ['meeting_id', 'user_id', 'created_at'],
      src.meeting_participants.map((p) => [
        meetingUuid[p.meeting_id], userUuid[p.user_id], d(p.created_at),
      ])
    );
    console.log(
      `Imported ${src.meetings.length} meetings + ${src.meeting_participants.length} participants.`
    );

    // ----------------------------------------------------- notifications
    await insertRows(
      client,
      'public.notifications',
      ['id', 'user_id', 'lead_id', 'meeting_id', 'type', 'message', 'is_read',
       'created_at'],
      src.notifications.map((n) => [
        fixed('1', n.id), userUuid[n.user_id],
        n.lead_id != null ? leadUuid[n.lead_id] || null : null,
        n.meeting_id != null ? meetingUuid[n.meeting_id] || null : null,
        t(n.type) || 'lead', n.message, n.is_read || 0, d(n.created_at),
      ])
    );

    await insertRows(
      client,
      'public.meeting_reminders',
      ['meeting_id', 'user_id', 'remind_at', 'offset_minutes', 'status',
       'notification_id', 'sent_at', 'created_at'],
      src.meeting_reminders.map((r) => [
        meetingUuid[r.meeting_id], userUuid[r.user_id], r.remind_at,
        r.offset_minutes, r.status,
        r.notification_id != null ? notifUuid[r.notification_id] || null : null,
        d(r.sent_at), d(r.created_at),
      ])
    );
    console.log(
      `Imported ${src.notifications.length} notifications + ${src.meeting_reminders.length} reminders.`
    );

    // -------------------------------------------------------- activity log
    await insertRows(
      client,
      'public.activity_log',
      ['lead_id', 'author_id', 'note', 'type', 'sentiment', 'summary',
       'action_items', 'created_at'],
      src.activity_log.map((a) => [
        leadUuid[a.lead_id], userUuid[a.author_id], a.note,
        t(a.type) || 'note', t(a.sentiment) || 'neutral', t(a.summary),
        t(a.action_items), d(a.created_at),
      ])
    );
    console.log(`Imported ${src.activity_log.length} activity entries.`);

    // -------------------------------------------------------------- tasks
    await insertRows(
      client,
      'public.tasks',
      ['lead_id', 'contact_id', 'title', 'due_date', 'status', 'priority',
       'assigned_to', 'created_at', 'completed_at'],
      src.tasks.map((k) => [
        k.lead_id != null ? leadUuid[k.lead_id] || null : null,
        k.contact_id != null ? contactUuid[k.contact_id] || null : null,
        k.title, k.due_date, k.status, k.priority,
        k.assigned_to != null ? userUuid[k.assigned_to] || null : null,
        d(k.created_at), d(k.completed_at),
      ])
    );
    console.log(`Imported ${src.tasks.length} tasks.`);

    await insertRows(
      client,
      'public.lead_co_assignments',
      ['lead_id', 'user_id'],
      src.lead_co_assignments.map((c) => [leadUuid[c.lead_id], userUuid[c.user_id]])
    );

    // ---------------------------------------------------- assignment rules
    await insertRows(
      client,
      'public.assignment_rules',
      ['field_name', 'field_value', 'assign_to_user_id', 'priority', 'is_active'],
      src.assignment_rules.map((r) => [
        r.field_name, r.field_value, userUuid[r.assign_to_user_id],
        r.priority, b(r.is_active),
      ])
    );

    // ------------------------------------------------------ email workflows
    await insertRows(
      client,
      'public.email_workflows',
      ['id', 'name', 'trigger_event', 'subject', 'body_template', 'is_active',
       'created_at'],
      src.email_workflows.map((w) => [
        fixed('2', w.id), w.name, w.trigger_event, w.subject, w.body_template,
        b(w.is_active), d(w.created_at),
      ])
    );
    await insertRows(
      client,
      'public.email_logs',
      ['lead_id', 'workflow_id', 'recipient_email', 'recipient_name', 'subject',
       'body', 'status', 'sent_at'],
      src.email_logs.map((e) => [
        leadUuid[e.lead_id],
        e.workflow_id != null ? workflowUuid[e.workflow_id] || null : null,
        e.recipient_email, e.recipient_name, e.subject, e.body, e.status,
        d(e.sent_at),
      ])
    );
    console.log(
      `Imported ${src.email_workflows.length} workflows + ${src.email_logs.length} email logs.`
    );

    // ---------------------------------------------------------- proposals
    await insertRows(
      client,
      'public.proposals',
      ['lead_id', 'company_id', 'title', 'status', 'total_amount', 'currency',
       'valid_until', 'scope_of_work', 'line_items', 'terms',
       'client_contact_name', 'client_contact_email', 'company_signer_name',
       'created_by', 'created_at', 'updated_at'],
      src.proposals.map((p) => [
        p.lead_id != null ? leadUuid[p.lead_id] || null : null,
        p.company_id != null ? companyUuid[p.company_id] || null : null,
        p.title, p.status, p.total_amount, p.currency, d(p.valid_until),
        t(p.scope_of_work), t(p.line_items), t(p.terms), t(p.client_contact_name),
        t(p.client_contact_email), t(p.company_signer_name),
        p.created_by != null ? userUuid[p.created_by] || null : null,
        d(p.created_at), d(p.updated_at),
      ])
    );

    await insertRows(
      client,
      'public.lead_suppressions',
      ['sheet_row_id', 'lead_name', 'lead_id', 'deleted_by', 'created_at'],
      src.lead_suppressions.map((s) => [
        t(s.sheet_row_id), s.lead_name,
        s.lead_id != null ? leadUuid[s.lead_id] || null : null,
        t(s.deleted_by), d(s.created_at),
      ])
    );

    // ------------------------------------------------------ sheets sync
    await insertRows(
      client,
      'public.sheets_sync_config',
      ['id', 'sheet_url', 'sheet_name', 'worksheet_name', 'auto_sync',
       'show_agent_leads_menu', 'last_synced_at', 'total_synced'],
      src.sheets_sync_config.map((c) => [
        c.id, t(c.sheet_url), t(c.sheet_name) || 'Leads',
        t(c.worksheet_name) || 'sheet 1', b(c.auto_sync), b(c.show_agent_leads_menu),
        d(c.last_synced_at), c.total_synced || 0,
      ])
    );
    await insertRows(
      client,
      'public.sheets_sync_logs',
      ['rows_found', 'new_leads', 'status', 'message', 'created_at'],
      src.sheets_sync_logs.map((l) => [
        l.rows_found, l.new_leads, t(l.status), t(l.message), d(l.created_at),
      ])
    );
    await insertRows(
      client,
      'public.sheets_buffer',
      ['sheet_row_id', 'date', 'name', 'contact_source', 'main_features',
       'mark_lead', 'email', 'phone', 'company', 'role_title', 'industry',
       'region', 'estimated_value', 'message', 'synced', 'created_at'],
      src.sheets_buffer.map((s) => [
        t(s.sheet_row_id), t(s.date), s.name, t(s.contact_source),
        t(s.main_features), t(s.mark_lead), t(s.email), t(s.phone), t(s.company),
        t(s.role_title), t(s.industry), t(s.region), s.estimated_value,
        t(s.message), b(s.synced), d(s.created_at),
      ])
    );
    console.log(
      `Imported sheets config + ${src.sheets_sync_logs.length} sync logs + ` +
        `${src.sheets_buffer.length} buffered rows.`
    );

    // -------------------------------------------------------- automations
    await insertRows(
      client,
      'public.automation_rules',
      ['id', 'name', 'trigger_event', 'action_type', 'description', 'is_active'],
      src.automation_rules.map((a) => [
        fixed('3', a.id), a.name, a.trigger_event, a.action_type, a.description,
        b(a.is_active),
      ])
    );
    await insertRows(
      client,
      'public.automation_logs',
      ['rule_name', 'lead_id', 'lead_name', 'action_taken', 'created_at'],
      src.automation_logs.map((l) => [
        l.rule_name, l.lead_id != null ? leadUuid[l.lead_id] || null : null,
        t(l.lead_name), l.action_taken, d(l.created_at),
      ])
    );
    console.log(
      `Imported ${src.automation_rules.length} automation rules + ` +
        `${src.automation_logs.length} automation logs.`
    );

    // --------------------------------------------- intake form configuration
    await insertRows(
      client,
      'public.client_form_fields',
      ['label', 'type', 'required', 'placeholder', 'options', 'enabled',
       'sort_order', 'created_at'],
      src.client_form_fields.map((f) => [
        f.label, f.type, b(f.required), t(f.placeholder), t(f.options),
        b(f.enabled), f.sort_order, d(f.created_at),
      ])
    );
    await insertRows(
      client,
      'public.website_checklist',
      ['id', 'label', 'enabled', 'sort_order', 'created_at'],
      src.website_checklist.map((c) => [
        c.id, c.label, b(c.enabled), c.sort_order, d(c.created_at),
      ])
    );
    await insertRows(
      client,
      'public.website_type_assignments',
      ['checklist_id', 'user_id', 'created_at'],
      src.website_type_assignments.map((a) => [
        a.checklist_id, userUuid[a.user_id], d(a.created_at),
      ])
    );
    await insertRows(
      client,
      'public.lead_requirements',
      ['lead_id', 'checklist_id', 'label'],
      src.lead_requirements.map((r) => [leadUuid[r.lead_id], r.checklist_id, r.label])
    );
    console.log(
      `Imported form fields (${src.client_form_fields.length}), checklist ` +
        `(${src.website_checklist.length}), type assignments ` +
        `(${src.website_type_assignments.length}), lead requirements ` +
        `(${src.lead_requirements.length}).`
    );

    await client.query('COMMIT');
    console.log('Transaction committed.');
  } catch (err) {
    await client.query('ROLLBACK');
    await client.end();
    console.error('Import FAILED — nothing was committed:', err.message);
    process.exit(1);
  }

  await verifyCounts(client, src);
  await client.end();
  console.log('\nImport complete.');
}

/** Side-by-side row counts: SQLite source vs Supabase target. */
async function verifyCounts(client, src) {
  const pairs = [
    ['users', 'users'], ['leads', 'clients'], ['companies', 'companies'],
    ['contacts', 'contacts'], ['tasks', 'tasks'], ['activity_log', 'activity_log'],
    ['notifications', 'notifications'], ['meetings', 'meetings'],
    ['meeting_participants', 'meeting_participants'],
    ['meeting_reminders', 'meeting_reminders'],
    ['lead_co_assignments', 'lead_co_assignments'],
    ['assignment_rules', 'assignment_rules'], ['email_workflows', 'email_workflows'],
    ['email_logs', 'email_logs'], ['proposals', 'proposals'],
    ['lead_suppressions', 'lead_suppressions'],
    ['sheets_sync_config', 'sheets_sync_config'],
    ['sheets_sync_logs', 'sheets_sync_logs'], ['sheets_buffer', 'sheets_buffer'],
    ['automation_rules', 'automation_rules'], ['automation_logs', 'automation_logs'],
    ['client_form_fields', 'client_form_fields'],
    ['website_checklist', 'website_checklist'],
    ['website_type_assignments', 'website_type_assignments'],
    ['lead_requirements', 'lead_requirements'],
  ];
  console.log('\nVerification (sqlite -> supabase):');
  let ok = true;
  for (const [sqTable, pgTable] of pairs) {
    const expected = src[sqTable]?.length ?? 0;
    const res = await client.query(`SELECT count(*)::int AS c FROM public."${pgTable}"`);
    const actual = res.rows[0].c;
    const mark = expected === actual ? 'OK ' : 'MISMATCH';
    if (expected !== actual) ok = false;
    console.log(`  ${mark} ${pgTable.padEnd(26)} ${expected} -> ${actual}`);
  }
  const authRes = await client.query(
    `SELECT count(*)::int AS c FROM auth.users WHERE id::text LIKE 'b0000000-%'`
  );
  console.log(`  ${src.users.length === authRes.rows[0].c ? 'OK ' : 'MISMATCH'} auth.users (imported)   ${src.users.length} -> ${authRes.rows[0].c}`);
  if (!ok) {
    console.error('\nVerification found mismatches — review the output above.');
    process.exit(1);
  }
  console.log('All table counts match.');
}

main().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
