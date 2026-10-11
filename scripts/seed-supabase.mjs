#!/usr/bin/env node
/**
 * Seeds the Supabase (Postgres) backend with realistic CRM sample data.
 *
 * Usage:
 *   npm run db:seed                 # wipe the sample tables + seed
 *   node scripts/seed-supabase.mjs --keep   # seed without wiping
 *
 * Connection is read from .env: SUPABASE_DATABASE_URL.
 *
 * Design notes:
 *  - The connection string is read from the environment ONLY. Never hardcode
 *    credentials in this file.
 *  - Idempotent: re-running replaces the sample data instead of duplicating it.
 *  - `auth.users` rows are created first because most ownership columns
 *    reference auth.users(id). clients.assigned_to instead references
 *    public.users(id) (the staff directory), so auth uuids are mapped to
 *    directory rows before the client inserts.
 *  - Supabase's auth.users stores identity metadata in raw_user_meta_data
 *    (InsForge used a `profile` column); the columns below match Supabase.
 *  - NOTE: this replaces business data with samples. To load your real CRM
 *    data instead, run `npm run db:import`.
 */

import path from 'path';
import dotenv from 'dotenv';
import { Client } from 'pg';

dotenv.config({ path: path.join(process.cwd(), '.env') });

const url =
  process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL || process.env.PG_URL;

if (!url) {
  console.error(
    'Missing connection string. Set SUPABASE_DATABASE_URL in .env, e.g.\n' +
      '  SUPABASE_DATABASE_URL="postgresql://user:pass@host:6543/postgres?sslmode=require"'
  );
  process.exit(2);
}

// pg parses `sslmode` from the URL, which would override the explicit
// `ssl: { rejectUnauthorized: false }` below (needed for the Supabase
// pooler's certificate chain) — so strip it; TLS stays on via `ssl`.
const [urlBase, urlQuery = ''] = url.split('?');
const keptParams = urlQuery.split('&').filter((p) => p && !p.startsWith('sslmode='));
const dbUrl = keptParams.length ? `${urlBase}?${keptParams.join('&')}` : urlBase;

const KEEP = process.argv.includes('--keep');

// Fixed UUIDs keep the seed deterministic and easy to re-reference.
export const USERS = {
  admin: 'a0000000-0000-4000-8000-000000000001',
  sarah: 'a0000000-0000-4000-8000-000000000002',
  emp2: 'a0000000-0000-4000-8000-000000000003',
  emp3: 'a0000000-0000-4000-8000-000000000004',
};

export const AUTH_USERS = [
  [USERS.admin, 'admin@binswebsite.example', 'Admin'],
  [USERS.sarah, 'sarah@binswebsite.example', 'Sarah'],
  [USERS.emp2, 'emp2@binswebsite.example', 'Employee 2'],
  [USERS.emp3, 'emp3@binswebsite.example', 'Employee 3'],
];

// [company, name, email, region, status, value, priority, probability, owner, source]
export const LEADS = [
  ['Sterling Systems', 'Marcus Sterling', 'marcus@sterlingtech.example', 'West', 'Negotiation', 50000, 'High', 65, USERS.sarah, 'Website Form'],
  ['Ahmed Trading LLC', 'Sara Ahmed', 'sara.ahmed@ahmedtrading.example', 'West', 'Demo Scheduled', 48000, 'High', 55, USERS.sarah, 'Website Form'],
  ['Farouk Holdings', 'Omar Farouk', 'omar.farouk@faroukholdings.example', 'East', 'Closed Won', 72000, 'High', 100, USERS.emp2, 'Website Form'],
  ['Al Ghubrah Dental', 'Noor Al Balushi', 'noor@alghubrahdental.example', 'East', 'Contacted', 42000, 'Medium', 30, USERS.emp2, 'Google Sheets (sheet 1)'],
  ['Muscat Logistics', 'Yusuf Al Hinai', 'yusuf@muscatlogistics.example', 'North', 'New', 35000, 'Medium', 15, USERS.emp3, 'Website Form'],
  ['Salalah Resorts', 'Priya Menon', 'priya@salalahresorts.example', 'South', 'Negotiation', 61000, 'High', 70, USERS.emp3, 'Referral'],
  ['Buraimi Foods', 'Khalid Al Siyabi', 'khalid@buraimifoods.example', 'Other', 'Closed Lost', 25000, 'Low', 0, USERS.sarah, 'Website Form'],
  ['Sohar Manufacturing', 'Aisha Rahman', 'aisha@soharmfg.example', 'North', 'New', 55000, 'Medium', 20, USERS.emp2, 'Website Form'],
  ['DupeCo Testing', 'Jordan Blake', 'jordan@dupeco.example', 'West', 'Contacted', 18000, 'Low', 25, USERS.sarah, 'Website Form'],
  ['Ibri Tech Hub', 'Rashid Al Amri', 'rashid@ibritech.example', 'East', 'Demo Scheduled', 80000, 'High', 45, USERS.emp3, 'Google Sheets (sheet 1)'],
  ['Khasab Seafood', 'Fatma Saidi', 'fatma@khasabseafood.example', 'South', 'New', 30000, 'Medium', 10, USERS.sarah, 'Website Form'],
  ['Rustaq Ceramics', 'Hassan Ghanim', 'hassan@rustaqceramics.example', 'Other', 'Closed Won', 95000, 'High', 100, USERS.emp2, 'Referral'],
];

export const COMPANIES = {
  'Sterling Systems': ['sterlingtech.example', 'SaaS', '11-50'],
  'Ahmed Trading LLC': ['ahmedtrading.example', 'Trading', '51-200'],
  'Farouk Holdings': ['faroukholdings.example', 'Holding', '201-500'],
  'Salalah Resorts': ['salalahresorts.example', 'Hospitality', '201-500'],
  'Rustaq Ceramics': ['rustaqceramics.example', 'Manufacturing', '51-200'],
};

// [title, company, dayOffset, start, end, attendees, notes, status]
export const MEETINGS = [
  ['Client discussion', 'Sterling Systems', 1, '18:00', '19:00', [USERS.sarah], 'Quarterly roadmap review', 'scheduled'],
  ['Contract walkthrough', 'Ahmed Trading LLC', 1, '10:00', '11:00', [USERS.sarah], 'Review signed scope', 'scheduled'],
  ['Kickoff meeting', 'Farouk Holdings', 2, '09:30', '11:00', [USERS.emp2, USERS.admin], 'Onboarding kickoff', 'scheduled'],
  ['Demo session', 'Al Ghubrah Dental', 3, '15:00', '16:00', [USERS.emp2], 'Live product demo', 'scheduled'],
  ['Pricing negotiation', 'Salalah Resorts', 1, '13:00', '14:00', [USERS.emp3, USERS.sarah], 'Finalize commercials', 'scheduled'],
  ['Discovery call', 'Muscat Logistics', 5, '11:00', '11:45', [USERS.emp3], 'Understand requirements', 'scheduled'],
  ['Onboarding review', 'Rustaq Ceramics', 14, '16:30', '17:30', [USERS.emp2], 'Post-launch check-in', 'completed'],
  ['Cancelled sync', 'Sohar Manufacturing', -3, '12:00', null, [USERS.emp2], 'Rescheduled by client', 'cancelled'],
];

async function main() {
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  });

  await client.connect();
  console.log('Connected to Supabase Postgres.');

  if (!KEEP) {
    // Child rows first so FKs never block the truncate.
    await client.query(`
      TRUNCATE meeting_reminders, meeting_participants, notifications,
               activity_log, tasks, meetings, lead_co_assignments,
               clients, contacts, companies
      RESTART IDENTITY CASCADE
    `);
    // auth.users is Supabase-owned (GoTrue); only remove rows this seed created.
    await client.query('DELETE FROM auth.users WHERE id = ANY($1::uuid[])', [Object.values(USERS)]);
    console.log('Cleared existing CRM data.');
  }

  // --------------------------------------------------------------- users
  for (const [id, email, name] of AUTH_USERS) {
    await client.query(
      `INSERT INTO auth.users
         (id, instance_id, aud, role, email, email_confirmed_at,
          raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
       VALUES ($1, '00000000-0000-0000-0000-000000000000', 'authenticated',
               'authenticated', $2, now(),
               '{"provider":"email","providers":["email"]}', $3, now(), now())
       ON CONFLICT (id) DO UPDATE
         SET email = EXCLUDED.email,
             raw_user_meta_data = EXCLUDED.raw_user_meta_data,
             updated_at = now()`,
      [id, email, JSON.stringify({ name })]
    );
  }
  console.log('Seeded ' + AUTH_USERS.length + ' auth users.');

  // Link the staff directory (public.users) to the fresh auth identities.
  // Production accounts created by the migration (Admin@gmail.com, etc.)
  // keep their row; their auth_user_id stays NULL until they get auth rows.
  for (const [id, email, name] of AUTH_USERS) {
    await client.query(
      `INSERT INTO users (auth_user_id, name, email, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (lower(email)) DO UPDATE
         SET auth_user_id = EXCLUDED.auth_user_id,
             name = EXCLUDED.name`,
      [id, name, email, id === USERS.admin ? 'admin' : 'employee']
    );
  }
  console.log('Linked ' + AUTH_USERS.length + ' staff directory users.');

  // clients.assigned_to references public.users.id (staff directory), not
  // auth.users.id — map auth uuids to their directory rows for the inserts.
  const staffRes = await client.query(
    'SELECT id, auth_user_id FROM users WHERE auth_user_id IS NOT NULL'
  );
  const userIdByAuth = Object.fromEntries(
    staffRes.rows.map((r) => [r.auth_user_id, r.id])
  );

  // ----------------------------------------------------------- companies
  const companyIds = {};
  for (const [name, meta] of Object.entries(COMPANIES)) {
    const res = await client.query(
      `INSERT INTO companies (name, domain, industry, size) VALUES ($1,$2,$3,$4) RETURNING id`,
      [name, meta[0], meta[1], meta[2]]
    );
    companyIds[name] = res.rows[0].id;
  }
  console.log('Seeded ' + Object.keys(companyIds).length + ' companies.');

  // --------------------------------------------------------------- clients
  const leadIds = {};
  for (const row of LEADS) {
    const [company, name, email, region, status, value, priority, prob, owner, source] = row;
    const res = await client.query(
      `INSERT INTO clients
         (name, email, phone, company, message, region, status, priority,
          estimated_value, probability, assigned_to, company_id, source, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,
               now() - (random() * interval '120 days'))
       RETURNING id`,
      [name, email, '+968 9' + Math.floor(1000000 + Math.random() * 8999999), company,
       'Interested in a new website. Budget around $' + value.toLocaleString() + '.',
       region, status, priority, value, prob, userIdByAuth[owner] || null,
       companyIds[company] || null, source]
    );
    leadIds[name] = res.rows[0].id;
  }
  console.log('Seeded ' + LEADS.length + ' clients.');

  // Co-ownership: a lead can involve several employees (website-type rule).
  for (const [name, extra] of [['Aisha Rahman', USERS.sarah], ['Priya Menon', USERS.sarah]]) {
    await client.query(
      `INSERT INTO lead_co_assignments (lead_id, user_id)
       SELECT $1,$2 WHERE NOT EXISTS (
         SELECT 1 FROM lead_co_assignments WHERE lead_id = $1 AND user_id = $2)`,
      [leadIds[name], extra]
    );
  }

  // ------------------------------------------------------------ contacts
  for (const [name, company] of [
    ['Marcus Sterling', 'Sterling Systems'],
    ['Sara Ahmed', 'Ahmed Trading LLC'],
    ['Omar Farouk', 'Farouk Holdings'],
  ]) {
    const lead = LEADS.find((l) => l[1] === name);
    await client.query(
      `INSERT INTO contacts (company_id, name, email, role_title) VALUES ($1,$2,$3,$4)`,
      [companyIds[company], name, lead[2], 'Primary decision maker']
    );
  }
  console.log('Seeded 3 contacts.');

  // --------------------------------------------------------------- tasks
  const taskRows = [
    ['Send proposal and scope', 'Marcus Sterling', 'pending', 'high'],
    ['Follow up after demo', 'Sara Ahmed', 'pending', 'medium'],
    ['Prepare onboarding pack', 'Omar Farouk', 'completed', 'high'],
    ['Qualify budget and timeline', 'Yusuf Al Hinai', 'pending', 'medium'],
    ['Share revised pricing', 'Priya Menon', 'pending', 'high'],
    ['Archive lost opportunity', 'Khalid Al Siyabi', 'completed', 'low'],
  ];
  for (const [title, leadName, status, priority] of taskRows) {
    const lead = LEADS.find((l) => l[1] === leadName);
    await client.query(
      `INSERT INTO tasks (lead_id, title, status, priority, assigned_to, due_date)
       VALUES ($1,$2,$3,$4,$5, current_date + (random() * interval '14 days') - interval '7 days')`,
      [leadIds[leadName], title, status, priority, lead[8]]
    );
  }
  console.log('Seeded ' + taskRows.length + ' tasks.');

  // --------------------------------------------------------- activity log
  for (const [leadName, note] of [
    ['Marcus Sterling', 'Initial qualification call completed. Budget confirmed.'],
    ['Sara Ahmed', 'Demo scheduled with the technical team.'],
    ['Omar Farouk', 'Contract signed - moving to onboarding.'],
  ]) {
    const lead = LEADS.find((l) => l[1] === leadName);
    await client.query(
      `INSERT INTO activity_log (lead_id, author_id, note, type, created_at)
       VALUES ($1,$2,$3,'note', now() - (random() * interval '30 days'))`,
      [leadIds[leadName], lead[8], note]
    );
  }
  console.log('Seeded activity entries.');

  // =========================================================== MEETINGS
  // Every meeting gets participants and a reminder exactly one hour before.
  for (const [title, company, dayOffset, start, end, attendees, notes, status] of MEETINGS) {
    const lead = LEADS.find((l) => l[0] === company);
    const creator = lead[8];

    const meetingRes = await client.query(
      `INSERT INTO meetings
         (lead_id, title, purpose, notes, location, meeting_date, start_time, end_time,
          status, reminder_offset_minutes, created_by)
       VALUES ($1,$2,$3,$4,$5, current_date + $6::int, $7::time, $8::time, $9, 60, $10)
       RETURNING id, meeting_date, start_time, reminder_offset_minutes`,
      [leadIds[lead[1]], title, notes, 'Agenda: ' + notes + '. Bring the latest pricing sheet.',
       'Office - Meeting Room A', dayOffset, start, end, status, creator]
    );
    const m = meetingRes.rows[0];

    for (const userId of attendees) {
      await client.query(
        `INSERT INTO meeting_participants (meeting_id, user_id) VALUES ($1,$2)
         ON CONFLICT DO NOTHING`,
        [m.id, userId]
      );

      // Reminder = start time - offset (default 60 min => one hour before).
      if (status !== 'cancelled') {
        // remind_at = local start time - offset, expressed in UTC.
        const [hh, mm] = start.split(':').map(Number);
        const startsAt = new Date(Date.UTC(
          new Date().getUTCFullYear(), new Date().getUTCMonth(),
          new Date().getUTCDate() + dayOffset, hh, mm
        ));
        const remindAt = new Date(startsAt.getTime() - 60 * 60 * 1000);

        await client.query(
          `INSERT INTO meeting_reminders (meeting_id, user_id, remind_at, offset_minutes, status)
           VALUES ($1, $2, $3, 60, 'pending')
           ON CONFLICT (meeting_id, user_id) DO NOTHING`,
          [m.id, userId, remindAt.toISOString()]
        );
      }
    }
  }
  console.log('Seeded ' + MEETINGS.length + ' meetings with participants + reminders.');

  // -------------------------------------------------------- notifications
  const notif = await client.query(
    `INSERT INTO notifications (user_id, lead_id, type, message)
     SELECT $1, id, 'lead', 'New client assigned: ' || name FROM clients
     WHERE assigned_to = $1 LIMIT 3`,
    [USERS.sarah]
  );
  console.log('Seeded ' + notif.rowCount + ' notifications.');

  // -------------------------------------------------------------- summary
  const summary = await client.query(`
    SELECT
      (SELECT count(*) FROM clients)               AS clients,
      (SELECT count(*) FROM companies)            AS companies,
      (SELECT count(*) FROM contacts)             AS contacts,
      (SELECT count(*) FROM tasks)                AS tasks,
      (SELECT count(*) FROM meetings)             AS meetings,
      (SELECT count(*) FROM meeting_participants) AS participants,
      (SELECT count(*) FROM meeting_reminders)    AS reminders,
      (SELECT count(*) FROM activity_log)         AS activity,
      (SELECT count(*) FROM notifications)        AS notifications,
      (SELECT count(*) FROM lead_co_assignments)  AS co_assignments
  `);
  console.log('\nSeeded totals:');
  console.log(JSON.stringify(summary.rows[0], null, 2));

  await client.end();
  console.log('\nDone.');
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
