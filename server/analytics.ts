// ==========================================================================
// ANALYTICS READ MODELS (admin intelligence center)
// ==========================================================================
// Every number served here is aggregated LIVE from the same SQLite tables the
// rest of the CRM writes to. Nothing is cached, seeded or invented.
//
// DEFINITIONS (single source of truth, mirrored by the UI):
//   * "Client"      = `leads` row with deleted_at IS NULL (the CRM's own
//                     definition - the Leads pages ARE the client database).
//   * Client stages = the CRM's lead statuses, in pipeline order:
//                       New -> Contacted -> Demo Scheduled -> Negotiation
//                            -> Closed Won / Closed Lost
//     Active (open) = any open stage, Completed = 'Closed Won',
//     Dropped       = 'Closed Lost', New = 'New'.
//   * "Employee"    = users row with role in ('admin','employee').
//   * Active employee (period) = staff who inside that period authored an
//     activity note, updated an owned client, or completed an assigned task.
//   * Complaints    = complaints (Active/Resolved) + complaint_events
//     (opened/closed/reopened/reassigned): the only entity with a real
//     timestamped lifecycle, so it alone gets true resolution trends.
//
// HONESTY RULE: lead status changes are only stored as free-text notes, so
// this module NEVER derives per-period completion/drop trends. Those are
// reported as current totals only, and the UI labels them that way.

import type { Express, Request, Response } from 'express';
import { queryAll, queryOne } from './db.js';
import { authenticateToken, requireAdmin } from './auth.js';
import {
  supabasePersistenceEnabled,
  syncSupabaseLeadAssignmentsToSqlite,
} from './supabaseStaffSync.js';

// --------------------------------------------------------------------------
// Constants
// --------------------------------------------------------------------------

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Demo Scheduled',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
] as const;

const OPEN_STATUSES = ['New', 'Contacted', 'Demo Scheduled', 'Negotiation'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_BUCKETS = 40;

type Granularity = 'day' | 'week' | 'month';

export interface AnalyticsRange {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  days: number;
  granularity: Granularity;
}

// --------------------------------------------------------------------------
// Date helpers (plain local calendar days: YYYY-MM-DD)
// --------------------------------------------------------------------------

function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function parseDay(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function shiftDay(iso: string, days: number): string {
  const d = parseDay(iso);
  d.setDate(d.getDate() + days);
  return isoDay(d);
}

function daySpan(from: string, to: string): number {
  const ms = parseDay(to).getTime() - parseDay(from).getTime();
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

/**
 * Reads `from` / `to` from the query string and derives the equivalent
 * previous period (same length, immediately before) plus the bucket size used
 * by every time-series. Defaults to the last 30 days.
 */
export function readRange(query: Request['query']): AnalyticsRange {
  const rawFrom = typeof query.from === 'string' ? query.from : '';
  const rawTo = typeof query.to === 'string' ? query.to : '';
  const today = isoDay(new Date());
  let to = DATE_RE.test(rawTo) ? rawTo : today;
  let from = DATE_RE.test(rawFrom) ? rawFrom : shiftDay(to, -29);
  if (from > to) [from, to] = [to, from];
  const days = daySpan(from, to);
  const previousTo = shiftDay(from, -1);
  const previousFrom = shiftDay(previousTo, -(days - 1));
  const granularity: Granularity = days <= 45 ? 'day' : days <= 180 ? 'week' : 'month';
  return { from, to, previousFrom, previousTo, days, granularity };
}

/** Bucket key SQLite produces for a timestamp at the given granularity. */
function bucketExpr(column: string, granularity: Granularity): string {
  if (granularity === 'day') return `date(${column})`;
  if (granularity === 'week') return `date(${column}, 'weekday 0', '-6 days')`;
  return `strftime('%Y-%m', ${column})`;
}

/** Every bucket key between `from` and `to`, inclusive, for the granularity. */
function bucketKeys(range: AnalyticsRange): string[] {
  const keys: string[] = [];
  if (range.granularity === 'day') {
    let cursor = range.from;
    while (cursor <= range.to && keys.length < MAX_BUCKETS * 3) {
      keys.push(cursor);
      cursor = shiftDay(cursor, 1);
    }
  } else if (range.granularity === 'week') {
    const start = parseDay(range.from);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // align to Monday
    let cursor = isoDay(start);
    while (cursor <= range.to && keys.length < MAX_BUCKETS * 2) {
      keys.push(cursor);
      cursor = shiftDay(cursor, 7);
    }
  } else {
    const start = parseDay(range.from);
    const end = parseDay(range.to);
    let y = start.getFullYear();
    let m = start.getMonth();
    while (
      (y < end.getFullYear() || (y === end.getFullYear() && m <= end.getMonth())) &&
      keys.length < MAX_BUCKETS * 2
    ) {
      keys.push(`${y}-${String(m + 1).padStart(2, '0')}`);
      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
    }
  }
  return keys;
}

/** Human label for a bucket key (server-side so every chart agrees). */
function bucketLabel(key: string, granularity: Granularity): string {
  if (granularity === 'month') {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1).toLocaleString('en-US', {
      month: 'short',
      year: '2-digit',
    });
  }
  return parseDay(key).toLocaleString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Turns grouped SQL rows (`k` = bucket key, `v` = value) into a dense series
 * with no gaps, so charts never render misleading drops between data points.
 */
function denseSeries(
  range: AnalyticsRange,
  rows: Array<{ k: string | null; v: number | null }>,
  valueKey: string
): any[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.k) counts.set(String(row.k), num(row.v));
  }
  return bucketKeys(range).map((key) => ({
    key,
    label: bucketLabel(key, range.granularity),
    [valueKey]: counts.get(key) || 0,
  }));
}

// --------------------------------------------------------------------------
// Math + KPI helpers
// --------------------------------------------------------------------------

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Percent change vs the previous period; null when it cannot be shown. */
function delta(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function pct(part: number, whole: number): number {
  if (!whole) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

type Tone = 'neutral' | 'positive' | 'warning' | 'negative' | 'info';

export interface Kpi {
  key: string;
  label: string;
  value: number | null;
  /** "flow" = counted inside the selected period; "stock" = current state. */
  kind: 'flow' | 'stock';
  /** Plain-language definition shown on the card. */
  description: string;
  tone: Tone;
  previous: number | null;
  deltaPct: number | null;
  series?: Array<{ label: string; value: number }>;
}

function kpi(
  key: string,
  label: string,
  value: number,
  description: string,
  opts: {
    kind?: 'flow' | 'stock';
    tone?: Tone;
    previous?: number | null;
    series?: Array<{ label: string; value: number }>;
  } = {}
): Kpi {
  return {
    key,
    label,
    value,
    kind: opts.kind || 'stock',
    description,
    tone: opts.tone || 'neutral',
    previous: opts.previous === undefined ? null : opts.previous,
    deltaPct: opts.previous === undefined ? null : delta(value, opts.previous),
    series: opts.series,
  };
}

/** Count rows of `table` whose `column` falls inside a [start,end] day window. */
function countBetween(table: string, column: string, start: string, end: string, extra = ''): number {
  return num(
    queryOne(
      `SELECT COUNT(*) AS cnt FROM ${table}
       WHERE date(${column}) >= date(?) AND date(${column}) <= date(?)${extra}`,
      [start, end]
    )?.cnt
  );
}

/** Counts `column` bucketed over the range (dense, gap-free result). */
function bucketed(range: AnalyticsRange, sql: string, params: unknown[], valueKey: string): any[] {
  const rows = queryAll<{ k: string | null; v: number | null }>(sql, params as never[]);
  return denseSeries(range, rows, valueKey);
}

// --------------------------------------------------------------------------
// Shared SQL building blocks
// --------------------------------------------------------------------------

/** Primary owner OR website-type co-owner — the CRM's own "my client" rule. */
function ownedBy(alias: string): string {
  return `(${alias}.assigned_to = u.id OR EXISTS (
    SELECT 1 FROM lead_co_assignments ca WHERE ca.lead_id = ${alias}.id AND ca.user_id = u.id
  ))`;
}

interface ClientStock {
  total: number;
  active: number;
  completed: number;
  dropped: number;
  fresh: number;
  unassigned: number;
}

/** Current client lifecycle totals (soft-deleted clients excluded everywhere). */
function clientStock(): ClientStock {
  const row = queryOne<Record<string, unknown>>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status IN (${OPEN_STATUSES.map(() => '?').join(',')}) THEN 1 ELSE 0 END) AS active,
            SUM(CASE WHEN status = 'Closed Won' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN status = 'Closed Lost' THEN 1 ELSE 0 END) AS dropped,
            SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) AS fresh,
            SUM(CASE WHEN assigned_to IS NULL THEN 1 ELSE 0 END) AS unassigned
     FROM leads WHERE deleted_at IS NULL`,
    [...OPEN_STATUSES]
  );
  return {
    total: num(row?.total),
    active: num(row?.active),
    completed: num(row?.completed),
    dropped: num(row?.dropped),
    fresh: num(row?.fresh),
    unassigned: num(row?.unassigned),
  };
}

interface ComplaintStock {
  total: number;
  open: number;
  resolved: number;
  reopenedComplaints: number;
  reopenEvents: number;
  avgResolutionHours: number | null;
}

/** Current complaint state + lifetime average resolution time (hours). */
function complaintStock(): ComplaintStock {
  const row = queryOne<Record<string, unknown>>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN c.status = 'Active' THEN 1 ELSE 0 END) AS open_cnt,
            SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_cnt,
            SUM(CASE WHEN c.reopened_count > 0 THEN 1 ELSE 0 END) AS reopened_cnt,
            COALESCE(SUM(c.reopened_count), 0) AS reopen_events,
            AVG(CASE WHEN c.resolved_at IS NOT NULL
                 THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24 END) AS avg_hours
     FROM complaints c JOIN leads l ON l.id = c.lead_id
     WHERE l.deleted_at IS NULL`
  );
  return {
    total: num(row?.total),
    open: num(row?.open_cnt),
    resolved: num(row?.resolved_cnt),
    reopenedComplaints: num(row?.reopened_cnt),
    reopenEvents: num(row?.reopen_events),
    avgResolutionHours:
      row?.avg_hours === null || row?.avg_hours === undefined
        ? null
        : Math.round(num(row.avg_hours) * 10) / 10,
  };
}

interface EmployeeMetrics {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'employee';
  created_at: string;
  assignedClients: number;
  activeClients: number;
  completedClients: number;
  droppedClients: number;
  clientsCreated: number;
  clientsCreatedPrev: number;
  won: number;
  lost: number;
  conversionRate: number;
  activities: number;
  activitiesPrev: number;
  tasksCompleted: number;
  tasksCompletedPrev: number;
  tasksPending: number;
  complaintsAssigned: number;
  complaintsOpen: number;
  complaintsResolved: number;
  complaintsReopened: number;
  avgResolutionHours: number | null;
  /** Owned/co-owned clients touched inside the period (activity signal). */
  clientsTouched: number;
  /** True when the staff member recorded anything inside the period. */
  isActive: boolean;
  /** Transparent workload: open clients + pending tasks + open complaints. */
  workload: number;
  /** Recorded actions in the period: notes + tasks completed + complaints resolved. */
  actions: number;
}

/**
 * One query, one row per staff member, covering every employee metric used by
 * the overview snapshot, the employee center and the employee profile.
 * Correlated subqueries keep it a single pass; the staff table is small.
 */
function employeeMetrics(range: AnalyticsRange): EmployeeMetrics[] {
  const { from, to, previousFrom, previousTo } = range;
  const rows = queryAll<Record<string, unknown>>(
    `SELECT u.id, u.name, u.email, u.role, u.created_at,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND ${ownedBy('l')}) AS total_clients,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND l.status IN (${OPEN_STATUSES.map(() => '?').join(',')})
                AND ${ownedBy('l')}) AS active_clients,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND l.status = 'Closed Won' AND ${ownedBy('l')}) AS completed_clients,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND l.status = 'Closed Lost' AND ${ownedBy('l')}) AS dropped_clients,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND date(l.created_at) >= date(?)
                AND date(l.created_at) <= date(?) AND ${ownedBy('l')}) AS created_period,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND date(l.created_at) >= date(?)
                AND date(l.created_at) <= date(?) AND ${ownedBy('l')}) AS created_prev,
            (SELECT COUNT(*) FROM activity_log a
              WHERE a.author_id = u.id AND date(a.created_at) >= date(?)
                AND date(a.created_at) <= date(?)) AS activities,
            (SELECT COUNT(*) FROM activity_log a
              WHERE a.author_id = u.id AND date(a.created_at) >= date(?)
                AND date(a.created_at) <= date(?)) AS activities_prev,
            (SELECT COUNT(*) FROM tasks t
              WHERE t.assigned_to = u.id AND t.status = 'completed'
                AND date(t.completed_at) >= date(?) AND date(t.completed_at) <= date(?)) AS tasks_completed,
            (SELECT COUNT(*) FROM tasks t
              WHERE t.assigned_to = u.id AND t.status = 'completed'
                AND date(t.completed_at) >= date(?) AND date(t.completed_at) <= date(?)) AS tasks_completed_prev,
            (SELECT COUNT(*) FROM tasks t
              WHERE t.assigned_to = u.id AND t.status != 'completed') AS tasks_pending,
            (SELECT COUNT(*) FROM leads l
              WHERE l.deleted_at IS NULL AND date(l.updated_at) >= date(?)
                AND date(l.updated_at) <= date(?) AND ${ownedBy('l')}) AS clients_touched,
            (SELECT COUNT(*) FROM complaints c JOIN leads l ON l.id = c.lead_id
              WHERE l.deleted_at IS NULL AND c.assigned_to = u.id) AS complaints_total,
            (SELECT COUNT(*) FROM complaints c JOIN leads l ON l.id = c.lead_id
              WHERE l.deleted_at IS NULL AND c.assigned_to = u.id AND c.status = 'Active') AS complaints_open,
            (SELECT COUNT(*) FROM complaints c JOIN leads l ON l.id = c.lead_id
              WHERE l.deleted_at IS NULL AND c.assigned_to = u.id AND c.status = 'Resolved') AS complaints_resolved,
            (SELECT COUNT(*) FROM complaints c JOIN leads l ON l.id = c.lead_id
              WHERE l.deleted_at IS NULL AND c.assigned_to = u.id AND c.reopened_count > 0) AS complaints_reopened,
            (SELECT AVG((julianday(c.resolved_at) - julianday(c.created_at)) * 24)
               FROM complaints c JOIN leads l ON l.id = c.lead_id
              WHERE l.deleted_at IS NULL AND c.assigned_to = u.id
                AND c.resolved_at IS NOT NULL) AS avg_resolution_hours
     FROM users u
     WHERE u.role IN ('admin', 'employee')
     ORDER BY u.name ASC`,
    [
      ...OPEN_STATUSES, // active_clients
      from, to, // clients created in period
      previousFrom, previousTo, // clients created in previous period
      from, to, // activity notes
      previousFrom, previousTo, // activity notes (previous)
      from, to, // tasks completed
      previousFrom, previousTo, // tasks completed (previous)
      from, to, // owned clients touched
    ]
  );

  return rows.map((row) => {
    const completed = num(row.completed_clients);
    const dropped = num(row.dropped_clients);
    const activities = num(row.activities);
    const tasksCompleted = num(row.tasks_completed);
    const complaintsResolved = num(row.complaints_resolved);
    const tasksPending = num(row.tasks_pending);
    const complaintsOpen = num(row.complaints_open);
    return {
      id: num(row.id),
      name: String(row.name || ''),
      email: String(row.email || ''),
      role: (row.role === 'admin' ? 'admin' : 'employee') as 'admin' | 'employee',
      created_at: String(row.created_at || ''),
      assignedClients: num(row.total_clients),
      activeClients: num(row.active_clients),
      completedClients: completed,
      droppedClients: dropped,
      clientsCreated: num(row.created_period),
      clientsCreatedPrev: num(row.created_prev),
      won: completed,
      lost: dropped,
      conversionRate: pct(completed, completed + dropped),
      activities,
      activitiesPrev: num(row.activities_prev),
      tasksCompleted,
      tasksCompletedPrev: num(row.tasks_completed_prev),
      tasksPending,
      complaintsAssigned: num(row.complaints_total),
      complaintsOpen,
      complaintsResolved,
      complaintsReopened: num(row.complaints_reopened),
      avgResolutionHours:
        row.avg_resolution_hours === null || row.avg_resolution_hours === undefined
          ? null
          : Math.round(num(row.avg_resolution_hours) * 10) / 10,
      clientsTouched: num(row.clients_touched),
      isActive: activities + tasksCompleted + num(row.clients_touched) > 0,
      workload: num(row.active_clients) + tasksPending + complaintsOpen,
      actions: activities + tasksCompleted + complaintsResolved,
    };
  });
}

// --------------------------------------------------------------------------
// OVERVIEW — the "what is happening in my business right now?" read model
// --------------------------------------------------------------------------

function buildOverview(range: AnalyticsRange) {
  const { from, to, previousFrom, previousTo, granularity } = range;
  const stock = clientStock();
  const complaints = complaintStock();
  const today = isoDay(new Date());
  const notDeleted = ' AND lead_id IN (SELECT id FROM leads WHERE deleted_at IS NULL)';

  // ---- Flow metrics (inside the selected period vs the previous one) ----
  const newClients = countBetween('leads', 'created_at', from, to, ' AND deleted_at IS NULL');
  const newClientsPrev = countBetween('leads', 'created_at', previousFrom, previousTo, ' AND deleted_at IS NULL');
  const totalAsOf = num(
    queryOne(
      'SELECT COUNT(*) AS cnt FROM leads WHERE deleted_at IS NULL AND date(created_at) <= date(?)',
      [to]
    )?.cnt
  );
  const totalAsOfPrev = num(
    queryOne(
      'SELECT COUNT(*) AS cnt FROM leads WHERE deleted_at IS NULL AND date(created_at) <= date(?)',
      [previousTo]
    )?.cnt
  );
  const activityCount = (start: string, end: string) =>
    num(
      queryOne(
        `SELECT COUNT(*) AS cnt FROM activity_log a JOIN leads l ON l.id = a.lead_id
         WHERE l.deleted_at IS NULL AND date(a.created_at) >= date(?)
           AND date(a.created_at) <= date(?)`,
        [start, end]
      )?.cnt
    );
  const activities = activityCount(from, to);
  const activitiesPrev = activityCount(previousFrom, previousTo);
  const tasksDone = countBetween('tasks', 'completed_at', from, to, " AND status = 'completed'");
  const tasksDonePrev = countBetween('tasks', 'completed_at', previousFrom, previousTo, " AND status = 'completed'");
  const taskTotals = queryOne<Record<string, unknown>>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN status != 'completed' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status != 'completed' AND date(due_date) <= date(?) THEN 1 ELSE 0 END) AS due
     FROM tasks`,
    [today]
  );
  const meetingTotals = queryOne<Record<string, unknown>>(
    `SELECT SUM(CASE WHEN status = 'scheduled' AND meeting_date >= ? THEN 1 ELSE 0 END) AS upcoming,
            SUM(CASE WHEN status = 'completed' AND meeting_date >= ? AND meeting_date <= ? THEN 1 ELSE 0 END) AS completed_period,
            SUM(CASE WHEN status = 'completed' AND meeting_date >= ? AND meeting_date <= ? THEN 1 ELSE 0 END) AS completed_prev,
            SUM(CASE WHEN meeting_date >= ? AND meeting_date <= ? THEN 1 ELSE 0 END) AS in_period,
            SUM(CASE WHEN status = 'cancelled' AND meeting_date >= ? AND meeting_date <= ? THEN 1 ELSE 0 END) AS cancelled_period
     FROM meetings`,
    [today, from, to, previousFrom, previousTo, from, to, from, to]
  );
  const complaintsOpened = countBetween('complaints', 'created_at', from, to, notDeleted);
  const complaintsOpenedPrev = countBetween('complaints', 'created_at', previousFrom, previousTo, notDeleted);
  const complaintsResolvedPeriod = countBetween('complaints', 'resolved_at', from, to, notDeleted);
  const complaintsResolvedPrev = countBetween('complaints', 'resolved_at', previousFrom, previousTo, notDeleted);
  const staff = employeeMetrics(range);
  const activeStaff = staff.filter((s) => s.isActive).length;
  const winRate = pct(stock.completed, stock.completed + stock.dropped);

  // ---- Time series (dense buckets so charts never show false gaps) ----
  const growthNew = bucketed(
    range,
    `SELECT ${bucketExpr('l.created_at', granularity)} AS k, COUNT(*) AS v
       FROM leads l WHERE l.deleted_at IS NULL
        AND date(l.created_at) >= date(?) AND date(l.created_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'new'
  ) as Array<{ key: string; label: string; new: number }>;
  const growthDeleted = bucketed(
    range,
    `SELECT ${bucketExpr('l.deleted_at', granularity)} AS k, COUNT(*) AS v
       FROM leads l WHERE l.deleted_at IS NOT NULL
        AND date(l.deleted_at) >= date(?) AND date(l.deleted_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'deleted'
  ) as Array<{ key: string; label: string; deleted: number }>;
  const clientGrowth = growthNew.map((row, index) => {
    const removed = growthDeleted[index]?.deleted || 0;
    return { key: row.key, label: row.label, new: row.new, deleted: removed, net: row.new - removed };
  });
  const activitySeries = bucketed(
    range,
    `SELECT ${bucketExpr('a.created_at', granularity)} AS k, COUNT(*) AS v
       FROM activity_log a JOIN leads l ON l.id = a.lead_id
      WHERE l.deleted_at IS NULL AND date(a.created_at) >= date(?)
        AND date(a.created_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'activities'
  ) as Array<{ key: string; label: string; activities: number }>;
  const taskSeries = bucketed(
    range,
    `SELECT ${bucketExpr('t.completed_at', granularity)} AS k, COUNT(*) AS v
       FROM tasks t WHERE t.status = 'completed'
        AND date(t.completed_at) >= date(?) AND date(t.completed_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'completed'
  ) as Array<{ key: string; label: string; completed: number }>;
  const activityTrend = activitySeries.map((row, index) => ({
    key: row.key,
    label: row.label,
    activities: row.activities,
    tasksCompleted: taskSeries[index]?.completed || 0,
  }));

  // ---- Primary KPI cards (the six numbers an owner checks first) ----
  const primaryKpis: Kpi[] = [
    kpi('total_clients', 'Total clients', stock.total, 'Clients stored in the CRM (soft-deleted records excluded).', {
      series: clientGrowth.map((r) => ({ label: r.label, value: r.new })),
      previous: totalAsOfPrev,
    }),
    kpi('new_clients', 'New clients', newClients, `Clients created between ${from} and ${to}.`, {
      kind: 'flow',
      tone: 'positive',
      previous: newClientsPrev,
      series: clientGrowth.map((r) => ({ label: r.label, value: r.new })),
    }),
    kpi('active_clients', 'Active clients', stock.active, 'Clients in an open stage: New, Contacted, Demo Scheduled or Negotiation.', {
      tone: 'info',
    }),
    kpi('conversion_rate', 'Conversion rate', winRate, 'Closed Won ÷ decided clients (Closed Won + Closed Lost).', {
      tone: winRate >= 50 ? 'positive' : winRate > 0 ? 'warning' : 'neutral',
    }),
    kpi('open_complaints', 'Open complaints', complaints.open, 'Complaints currently in Active status.', {
      tone: complaints.open > 0 ? 'negative' : 'positive',
    }),
    kpi('pending_tasks', 'Pending tasks', num(taskTotals?.pending), 'Tasks not yet marked completed.', {
      tone: num(taskTotals?.pending) > 0 ? 'warning' : 'positive',
    }),
  ];

  // ---- Secondary strip (context numbers, kept compact in the UI) ----
  const secondaryKpis: Kpi[] = [
    kpi('active_employees', 'Active employees', activeStaff, `Staff who recorded activity between ${from} and ${to}.`, {
      kind: 'flow',
      tone: 'positive',
    }),
    kpi('inactive_employees', 'Inactive employees', staff.length - activeStaff, 'Staff with no recorded activity in the selected period.', {
      kind: 'flow',
      tone: 'warning',
    }),
    kpi('completed_clients', 'Completed clients', stock.completed, 'Clients currently in status Closed Won.', {
      tone: 'positive',
    }),
    kpi('dropped_clients', 'Dropped clients', stock.dropped, 'Clients currently in status Closed Lost.', {
      tone: 'negative',
    }),
    kpi('tasks_completed', 'Tasks completed', tasksDone, `Tasks marked completed between ${from} and ${to}.`, {
      kind: 'flow',
      tone: 'positive',
      previous: tasksDonePrev,
      series: activityTrend.map((r) => ({ label: r.label, value: r.tasksCompleted })),
    }),
    kpi('follow_ups_due', 'Follow-ups due', num(taskTotals?.due), 'Pending tasks whose due date is today or earlier.', {
      tone: num(taskTotals?.due) > 0 ? 'warning' : 'positive',
    }),
    kpi('meetings_upcoming', 'Upcoming meetings', num(meetingTotals?.upcoming), 'Meetings still scheduled from today onwards.', {
      tone: 'info',
    }),
    kpi('meetings_completed', 'Meetings held', num(meetingTotals?.completed_period), 'Meetings marked completed with a date inside the selected period.', {
      kind: 'flow',
      tone: 'positive',
      previous: num(meetingTotals?.completed_prev),
    }),
    kpi('complaints_opened', 'Complaints opened', complaintsOpened, `Complaints raised between ${from} and ${to}.`, {
      kind: 'flow',
      tone: complaintsOpened > 0 ? 'warning' : 'positive',
      previous: complaintsOpenedPrev,
    }),
    kpi('complaints_resolved', 'Complaints resolved', complaintsResolvedPeriod, `Complaints closed between ${from} and ${to}.`, {
      kind: 'flow',
      tone: 'positive',
      previous: complaintsResolvedPrev,
    }),
    kpi('reopened_complaints', 'Reopened complaints', complaints.reopenedComplaints, 'Complaints reopened at least once (current state).', {
      tone: complaints.reopenedComplaints > 0 ? 'negative' : 'positive',
    }),
    kpi('avg_resolution', 'Avg resolution', complaints.avgResolutionHours ?? 0, 'Average hours between opening and resolving a complaint (lifetime).', {
      tone: 'info',
    }),
    kpi('activities_logged', 'Activity logged', activities, `Notes and system activity recorded between ${from} and ${to}.`, {
      kind: 'flow',
      previous: activitiesPrev,
      series: activityTrend.map((r) => ({ label: r.label, value: r.activities })),
    }),
  ];

  // ---- Pipeline stage distribution (current state, one row per status) ----
  const statusRows = queryAll<{ status: string; cnt: number }>(
    'SELECT status, COUNT(*) AS cnt FROM leads WHERE deleted_at IS NULL GROUP BY status'
  );
  const statusCount = new Map(statusRows.map((r) => [r.status, num(r.cnt)]));
  const stages = LEAD_STATUSES.map((status) => {
    const count = statusCount.get(status) || 0;
    return { status, count, sharePct: pct(count, stock.total) };
  });
  const statusGroups = [
    { name: 'Active', value: stock.active, tone: 'info' },
    { name: 'Completed', value: stock.completed, tone: 'positive' },
    { name: 'Dropped', value: stock.dropped, tone: 'negative' },
  ].filter((group) => group.value > 0);

  // ---- Lead sources (where clients come from) ----
  const sources = queryAll<{ source: string; cnt: number }>(
    `SELECT COALESCE(NULLIF(TRIM(source), ''), 'Unknown') AS source, COUNT(*) AS cnt
       FROM leads WHERE deleted_at IS NULL
      GROUP BY 1 ORDER BY cnt DESC LIMIT 10`
  ).map((row) => ({
    source: row.source,
    count: num(row.cnt),
    sharePct: pct(num(row.cnt), stock.total),
  }));

  // ---- Regional coverage (kept compatible with the legacy dashboard panel) ----
  const regions = queryAll<Record<string, unknown>>(
    `SELECT l.region,
            COUNT(l.id) AS lead_count,
            COALESCE(SUM(COALESCE(l.estimated_value, 15000)), 0) AS total_value,
            (SELECT u2.name FROM assignment_rules ar
               JOIN users u2 ON ar.assign_to_user_id = u2.id
              WHERE ar.field_name = 'region' AND ar.field_value = l.region
                AND ar.is_active = 1 LIMIT 1) AS active_rep_name
       FROM leads l WHERE l.deleted_at IS NULL
      GROUP BY l.region ORDER BY lead_count DESC`
  );

  // ---- Latest team notes (the "what happened most recently" feed) ----
  const recentActivity = queryAll<Record<string, unknown>>(
    `SELECT a.id, a.lead_id, l.name AS lead_name, l.company AS lead_company,
            COALESCE(a.author_name, u.name) AS author_name,
            COALESCE(a.author_role, u.role) AS author_role, a.note, a.created_at
       FROM activity_log a
       JOIN leads l ON l.id = a.lead_id
       JOIN users u ON u.id = a.author_id
      WHERE l.deleted_at IS NULL
      ORDER BY a.created_at DESC LIMIT 8`
  );

  // ---- Team snapshot (compact per-employee row for the overview table) ----
  const team = staff.map((member) => ({
    id: member.id,
    name: member.name,
    role: member.role,
    isActive: member.isActive,
    assignedClients: member.assignedClients,
    activeClients: member.activeClients,
    completedClients: member.completedClients,
    droppedClients: member.droppedClients,
    conversionRate: member.conversionRate,
    activities: member.activities,
    tasksCompleted: member.tasksCompleted,
    tasksPending: member.tasksPending,
    complaintsOpen: member.complaintsOpen,
    workload: member.workload,
    actions: member.actions,
  }));

  return {
    range: { from, to, previousFrom, previousTo, days: range.days, granularity },
    primaryKpis,
    secondaryKpis,
    trends: { clients: clientGrowth, activity: activityTrend },
    pipeline: {
      stages,
      groups: statusGroups,
      winRate,
      dropRate: pct(stock.dropped, stock.total),
      unassigned: stock.unassigned,
    },
    meetings: {
      upcoming: num(meetingTotals?.upcoming),
      inPeriod: num(meetingTotals?.in_period),
      completedInPeriod: num(meetingTotals?.completed_period),
      cancelledInPeriod: num(meetingTotals?.cancelled_period),
    },
    sources,
    regions,
    recentActivity,
    team,
  };
}

// --------------------------------------------------------------------------
// COMPLAINT ANALYTICS — opened / resolved / reopened over time
// --------------------------------------------------------------------------

function buildComplaints(range: AnalyticsRange) {
  const { from, to, previousFrom, previousTo, granularity } = range;
  const stock = complaintStock();
  const notDeleted = ' AND lead_id IN (SELECT id FROM leads WHERE deleted_at IS NULL)';

  const opened = countBetween('complaints', 'created_at', from, to, notDeleted);
  const openedPrev = countBetween('complaints', 'created_at', previousFrom, previousTo, notDeleted);
  const resolved = countBetween('complaints', 'resolved_at', from, to, notDeleted);
  const resolvedPrev = countBetween('complaints', 'resolved_at', previousFrom, previousTo, notDeleted);
  const reopenEvents = num(
    queryOne(
      `SELECT COUNT(*) AS cnt FROM complaint_events e
         JOIN complaints c ON c.id = e.complaint_id
         JOIN leads l ON l.id = c.lead_id
       WHERE l.deleted_at IS NULL AND e.event_type = 'reopened'
         AND date(e.created_at) >= date(?) AND date(e.created_at) <= date(?)`,
      [from, to]
    )?.cnt
  );
  const reopenEventsPrev = num(
    queryOne(
      `SELECT COUNT(*) AS cnt FROM complaint_events e
         JOIN complaints c ON c.id = e.complaint_id
         JOIN leads l ON l.id = c.lead_id
       WHERE l.deleted_at IS NULL AND e.event_type = 'reopened'
         AND date(e.created_at) >= date(?) AND date(e.created_at) <= date(?)`,
      [previousFrom, previousTo]
    )?.cnt
  );

  // Real timestamps: complaints carry opened/resolved, complaint_events carries
  // every reopen - so this trend is exact, not inferred.
  const openedSeries = bucketed(
    range,
    `SELECT ${bucketExpr('c.created_at', granularity)} AS k, COUNT(*) AS v
       FROM complaints c JOIN leads l ON l.id = c.lead_id
      WHERE l.deleted_at IS NULL AND date(c.created_at) >= date(?)
        AND date(c.created_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'opened'
  ) as Array<{ key: string; label: string; opened: number }>;
  const resolvedSeries = bucketed(
    range,
    `SELECT ${bucketExpr('c.resolved_at', granularity)} AS k, COUNT(*) AS v
       FROM complaints c JOIN leads l ON l.id = c.lead_id
      WHERE l.deleted_at IS NULL AND c.resolved_at IS NOT NULL
        AND date(c.resolved_at) >= date(?) AND date(c.resolved_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'resolved'
  ) as Array<{ key: string; label: string; resolved: number }>;
  const reopenedSeries = bucketed(
    range,
    `SELECT ${bucketExpr('e.created_at', granularity)} AS k, COUNT(*) AS v
       FROM complaint_events e
         JOIN complaints c ON c.id = e.complaint_id
         JOIN leads l ON l.id = c.lead_id
      WHERE l.deleted_at IS NULL AND e.event_type = 'reopened'
        AND date(e.created_at) >= date(?) AND date(e.created_at) <= date(?)
      GROUP BY k`,
    [from, to],
    'reopened'
  ) as Array<{ key: string; label: string; reopened: number }>;
  const trend = openedSeries.map((row, index) => ({
    key: row.key,
    label: row.label,
    opened: row.opened,
    resolved: resolvedSeries[index]?.resolved || 0,
    reopened: reopenedSeries[index]?.reopened || 0,
  }));

  const kpis: Kpi[] = [
    kpi('total_complaints', 'Total complaints', stock.total, 'Complaints raised for non-deleted clients (lifetime).'),
    kpi('open_complaints', 'Open complaints', stock.open, 'Complaints currently in Active status.', {
      tone: stock.open > 0 ? 'negative' : 'positive',
    }),
    kpi('resolved_complaints', 'Resolved complaints', stock.resolved, 'Complaints currently in Resolved status.', {
      tone: 'positive',
    }),
    kpi('opened_period', 'Opened this period', opened, `Complaints raised between ${from} and ${to}.`, {
      kind: 'flow',
      tone: opened > 0 ? 'warning' : 'positive',
      previous: openedPrev,
      series: trend.map((r) => ({ label: r.label, value: r.opened })),
    }),
    kpi('resolved_period', 'Resolved this period', resolved, `Complaints closed between ${from} and ${to}.`, {
      kind: 'flow',
      tone: 'positive',
      previous: resolvedPrev,
      series: trend.map((r) => ({ label: r.label, value: r.resolved })),
    }),
    kpi('reopen_events', 'Reopen events', reopenEvents, `Times a complaint was reopened between ${from} and ${to}.`, {
      kind: 'flow',
      tone: reopenEvents > 0 ? 'negative' : 'positive',
      previous: reopenEventsPrev,
      series: trend.map((r) => ({ label: r.label, value: r.reopened })),
    }),
    kpi('reopened_complaints', 'Reopened complaints', stock.reopenedComplaints, 'Distinct complaints reopened at least once.', {
      tone: stock.reopenedComplaints > 0 ? 'negative' : 'positive',
    }),
    kpi('avg_resolution', 'Avg resolution time', stock.avgResolutionHours ?? 0, 'Average hours from opening to resolving (lifetime, resolved complaints).', {
      tone: 'info',
    }),
    kpi(
      'resolution_rate',
      'Resolution rate',
      pct(stock.resolved, stock.total),
      'Resolved ÷ all complaints (current state).',
      { tone: pct(stock.resolved, stock.total) >= 80 ? 'positive' : 'warning' }
    ),
  ];

  // ---- Complaint handling per employee ----
  const byEmployee = employeeMetrics(range).map((member) => ({
    id: member.id,
    name: member.name,
    role: member.role,
    assigned: member.complaintsAssigned,
    open: member.complaintsOpen,
    resolved: member.complaintsResolved,
    reopened: member.complaintsReopened,
    avgResolutionHours: member.avgResolutionHours,
  }));

  // ---- Complaints by client (most recently touched first) ----
  const byClient = queryAll<Record<string, unknown>>(
    `SELECT c.id, c.lead_id, c.status, c.reopened_count, c.created_at, c.resolved_at,
            c.updated_at, l.name AS client_name, l.company, u.name AS handler
       FROM complaints c
       JOIN leads l ON l.id = c.lead_id
       LEFT JOIN users u ON u.id = c.assigned_to
      WHERE l.deleted_at IS NULL
      ORDER BY c.updated_at DESC LIMIT 10`
  ).map((row) => ({
    id: num(row.id),
    leadId: num(row.lead_id),
    clientName: String(row.client_name || ''),
    company: row.company ? String(row.company) : null,
    handler: row.handler ? String(row.handler) : null,
    status: String(row.status || 'Active'),
    reopened: num(row.reopened_count),
    openedAt: String(row.created_at || ''),
    resolvedAt: row.resolved_at ? String(row.resolved_at) : null,
    resolutionHours:
      row.resolved_at && row.created_at
        ? Math.round(
            ((new Date(String(row.resolved_at)).getTime() -
              new Date(String(row.created_at)).getTime()) /
              3600000) * 10
          ) / 10
        : null,
  }));

  return {
    range: { from, to, previousFrom, previousTo, days: range.days, granularity },
    kpis,
    trend,
    byEmployee,
    byClient,
  };
}

// --------------------------------------------------------------------------
// EMPLOYEE ANALYTICS CENTER — who is performing, who is overloaded, who is idle
// --------------------------------------------------------------------------

function buildEmployees(range: AnalyticsRange, rawSearch: string) {
  const search = rawSearch.trim().toLowerCase();
  const all = employeeMetrics(range);
  const rows = search
    ? all.filter((member) =>
        `${member.name} ${member.email}`.toLowerCase().includes(search)
      )
    : all;

  const stock = clientStock();
  const complaints = complaintStock();
  const sum = (pick: (member: EmployeeMetrics) => number) =>
    all.reduce((total, member) => total + pick(member), 0);

  const totalAssigned = sum((m) => m.assignedClients);
  const totalActions = sum((m) => m.actions);
  const activeCount = all.filter((m) => m.isActive).length;
  const tasksCompleted = sum((m) => m.tasksCompleted);
  const tasksCompletedPrev = sum((m) => m.tasksCompletedPrev);

  const kpis: Kpi[] = [
    kpi('total_employees', 'Total employees', all.length, 'Staff accounts in the directory (roles: admin, employee).'),
    kpi('active_employees', 'Active employees', activeCount, `Staff who recorded activity between ${range.from} and ${range.to}.`, {
      kind: 'flow',
      tone: 'positive',
    }),
    kpi('inactive_employees', 'Inactive employees', all.length - activeCount, 'Staff with no recorded activity in the selected period.', {
      kind: 'flow',
      tone: 'warning',
    }),
    kpi('with_clients', 'Employees with clients', all.filter((m) => m.assignedClients > 0).length, 'Staff owning or co-owning at least one client.', {
      tone: 'info',
    }),
    kpi('without_active', 'No active clients', all.filter((m) => m.activeClients === 0).length, 'Staff whose book contains no open client right now.', {
      tone: 'warning',
    }),
    kpi('assigned_clients', 'Total assigned clients', totalAssigned, 'Sum of clients owned or co-owned across the team.'),
    kpi('avg_clients', 'Avg clients / employee', Math.round((totalAssigned / Math.max(1, all.length)) * 10) / 10, 'Total assigned clients ÷ staff count.'),
    kpi('tasks_completed', 'Tasks completed', tasksCompleted, `Tasks completed by the team between ${range.from} and ${range.to}.`, {
      kind: 'flow',
      tone: 'positive',
      previous: tasksCompletedPrev,
    }),
    kpi('tasks_pending', 'Tasks pending', sum((m) => m.tasksPending), 'Tasks assigned to the team that are not completed yet.', {
      tone: sum((m) => m.tasksPending) > 0 ? 'warning' : 'positive',
    }),
    kpi('open_complaints', 'Open complaints', sum((m) => m.complaintsOpen), 'Complaints in Active status across all handlers.', {
      tone: sum((m) => m.complaintsOpen) > 0 ? 'negative' : 'positive',
    }),
    kpi('resolved_complaints', 'Resolved complaints', sum((m) => m.complaintsResolved), 'Complaints in Resolved status across all handlers.', {
      tone: 'positive',
    }),
    kpi('reopened_complaints', 'Reopened complaints', sum((m) => m.complaintsReopened), 'Complaints reopened at least once, by handler.', {
      tone: sum((m) => m.complaintsReopened) > 0 ? 'negative' : 'positive',
    }),
    kpi('avg_resolution', 'Avg resolution', complaints.avgResolutionHours ?? 0, 'Team-wide average hours between opening and resolving a complaint.', {
      tone: 'info',
    }),
    kpi('total_actions', 'Actions logged', totalActions, 'Activity notes + tasks completed + complaints resolved in the period.', {
      kind: 'flow',
    }),
  ];

  // Chart-ready aggregates (client re-sorts / filters the same rows).
  const clientDistribution = rows.map((m) => ({ name: m.name, assigned: m.assignedClients, active: m.activeClients }));
  const completionComparison = rows.map((m) => ({
    name: m.name,
    completed: m.completedClients,
    dropped: m.droppedClients,
  }));
  const activityComparison = rows.map((m) => ({
    name: m.name,
    activities: m.activities,
    tasksCompleted: m.tasksCompleted,
    complaintsResolved: m.complaintsResolved,
    actions: m.actions,
  }));
  const workload = rows.map((m) => ({
    name: m.name,
    activeClients: m.activeClients,
    tasksPending: m.tasksPending,
    complaintsOpen: m.complaintsOpen,
    workload: m.workload,
  }));
  const conversion = rows.map((m) => ({
    name: m.name,
    won: m.won,
    lost: m.lost,
    conversionRate: m.conversionRate,
  }));
  const complaintResolution = rows.map((m) => ({
    name: m.name,
    resolved: m.complaintsResolved,
    open: m.complaintsOpen,
    reopened: m.complaintsReopened,
    avgResolutionHours: m.avgResolutionHours,
  }));

  return {
    range: {
      from: range.from,
      to: range.to,
      previousFrom: range.previousFrom,
      previousTo: range.previousTo,
      days: range.days,
      granularity: range.granularity,
    },
    kpis,
    rows,
    charts: {
      clientDistribution,
      completionComparison,
      activityComparison,
      workload,
      conversion,
      complaintResolution,
    },
    totals: {
      assignedClients: totalAssigned,
      stockClients: stock.total,
      activeEmployees: activeCount,
    },
    filters: { search: search || null, matched: rows.length, total: all.length },
  };
}

// --------------------------------------------------------------------------
// EMPLOYEE DETAIL PROFILE — overview, performance, complaints, history
// --------------------------------------------------------------------------

type TimelineType = 'all' | 'activity' | 'task' | 'complaint';

function buildEmployeeDetail(
  employeeId: number,
  range: AnalyticsRange,
  timelineType: TimelineType,
  rawFrom: string,
  rawTo: string
) {
  const employee = queryOne<Record<string, unknown>>(
    "SELECT id, name, email, role, created_at FROM users WHERE id = ? AND role IN ('admin','employee')",
    [employeeId]
  );
  if (!employee) return null;

  const metrics = employeeMetrics(range).find((member) => member.id === employeeId);
  const from = DATE_RE.test(rawFrom) ? rawFrom : range.from;
  const to = DATE_RE.test(rawTo) ? rawTo : range.to;

  // Current status split of this employee's client book.
  const statusRows = queryAll<{ status: string; cnt: number }>(
    `SELECT l.status, COUNT(*) AS cnt FROM leads l
      WHERE l.deleted_at IS NULL
        AND (l.assigned_to = ? OR EXISTS (
          SELECT 1 FROM lead_co_assignments ca WHERE ca.lead_id = l.id AND ca.user_id = ?))
      GROUP BY l.status`,
    [employeeId, employeeId]
  );
  const statusCounts = LEAD_STATUSES.map((status) => ({
    status,
    count: num(statusRows.find((row) => row.status === status)?.cnt),
  }));

  // Period trend: clients created vs actions recorded.
  const createdSeries = bucketed(
    range,
    `SELECT ${bucketExpr('l.created_at', range.granularity)} AS k, COUNT(*) AS v
       FROM leads l WHERE l.deleted_at IS NULL
        AND (l.assigned_to = ? OR EXISTS (
          SELECT 1 FROM lead_co_assignments ca WHERE ca.lead_id = l.id AND ca.user_id = ?))
        AND date(l.created_at) >= date(?) AND date(l.created_at) <= date(?)
      GROUP BY k`,
    [employeeId, employeeId, range.from, range.to],
    'created'
  ) as Array<{ key: string; label: string; created: number }>;
  const actionSeries = bucketed(
    range,
    `SELECT ${bucketExpr('a.created_at', range.granularity)} AS k, COUNT(*) AS v
       FROM activity_log a WHERE a.author_id = ?
        AND date(a.created_at) >= date(?) AND date(a.created_at) <= date(?)
      GROUP BY k`,
    [employeeId, range.from, range.to],
    'actions'
  ) as Array<{ key: string; label: string; actions: number }>;
  const trend = createdSeries.map((row, index) => ({
    key: row.key,
    label: row.label,
    created: row.created,
    actions: actionSeries[index]?.actions || 0,
  }));

  // Complaint performance on this employee's own book.
  const complaintRow = queryOne<Record<string, unknown>>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN c.status = 'Active' THEN 1 ELSE 0 END) AS open_cnt,
            SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_cnt,
            SUM(CASE WHEN c.reopened_count > 0 THEN 1 ELSE 0 END) AS reopened_cnt,
            AVG(CASE WHEN c.resolved_at IS NOT NULL
                 THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24 END) AS avg_hours
       FROM complaints c JOIN leads l ON l.id = c.lead_id
      WHERE l.deleted_at IS NULL AND c.assigned_to = ?`,
    [employeeId]
  );
const eventLabel: Record<string, string> = {
      opened: 'Complaint opened',
      closed: 'Complaint resolved',
      reopened: 'Complaint reopened',
      reassigned: 'Complaint reassigned',
    };
    // ---- Per-client complaint list: every complaint + its full conversation ----
    const complaintList: Array<{
      id: number;
      leadId: number;
      clientName: string;
      company: string | null;
      status: string;
      handler: string | null;
      reopened: number;
      openedAt: string;
      resolvedAt: string | null;
      resolutionHours: number | null;
      messageCount: number;
      lastMessage: string | null;
      messages: Array<{ at: string; from: string; body: string; isClient: boolean }>;
      events: Array<{ at: string; type: string; title: string; detail: string; fromStatus: string | null; toStatus: string | null; actor: string | null }>;
    }> = [];
    const perClientRows = queryAll<Record<string, unknown>>(
      `SELECT c.id, c.lead_id, l.name AS client_name, l.company, c.status,
              u.name AS handler, c.reopened_count, c.created_at AS opened_at, c.resolved_at,
              (SELECT COUNT(*) FROM complaint_messages m WHERE m.complaint_id = c.id) AS message_count
         FROM complaints c
         JOIN leads l ON l.id = c.lead_id
         LEFT JOIN users u ON u.id = c.assigned_to
        WHERE l.deleted_at IS NULL AND c.assigned_to = ?
        ORDER BY c.updated_at DESC`,
      [employeeId]
    );
    for (const row of perClientRows) {
      if (!Number.isSafeInteger(row.id)) continue;
      const resolutionHours =
        row.resolved_at && row.opened_at
          ? Math.round(
              ((new Date(String(row.resolved_at)).getTime() - new Date(String(row.opened_at)).getTime()) /
                3600000) *
                10
            ) / 10
          : null;
      const messages = queryAll<Record<string, unknown>>(
        `SELECT m.created_at, m.body, m.sender_type, COALESCE(u.name, 'Client') AS sender_name
           FROM complaint_messages m
           LEFT JOIN users u ON u.id = m.sender_user_id
          WHERE m.complaint_id = ?
          ORDER BY m.created_at ASC`,
        [Number(row.id)]
      ).map((r) => ({
        at: String(r.created_at || ''),
        from: String(r.sender_name || ''),
        body: String(r.body || ''),
        isClient: String(r.sender_type || '') === 'client',
      }));
      const events = queryAll<Record<string, unknown>>(
        `SELECT e.created_at, e.event_type, e.note, e.from_status, e.to_status,
                actor.name AS actor_name
           FROM complaint_events e
           LEFT JOIN users actor ON actor.id = e.actor_user_id
          WHERE e.complaint_id = ?
          ORDER BY e.created_at ASC`,
        [Number(row.id)]
      ).map((r) => ({
        at: String(r.created_at || ''),
        type: String(r.event_type || 'event'),
        title: eventLabel[String(r.event_type)] || 'Complaint event',
        detail: String(r.note || `Complaint #${num(r.id)}`),
        fromStatus: r.from_status ? String(r.from_status) : null,
        toStatus: r.to_status ? String(r.to_status) : null,
        actor: r.actor_name != null ? String(r.actor_name) : null,
      }));
      const lastMessage = messages.length > 0 ? messages[messages.length - 1].body : null;
      complaintList.push({
        id: Number(row.id),
        leadId: num(row.lead_id),
        clientName: String(row.client_name || ''),
        company: row.company ? String(row.company) : null,
        status: String(row.status || 'Active'),
        handler: row.handler ? String(row.handler) : null,
        reopened: num(row.reopened_count),
        openedAt: String(row.opened_at || ''),
        resolvedAt: row.resolved_at ? String(row.resolved_at) : null,
        resolutionHours,
        messageCount: Number(row.message_count) || 0,
        lastMessage,
        messages,
        events,
      });
    }
    const complaints = {
      total: num(complaintRow?.total),
      open: num(complaintRow?.open_cnt),
      resolved: num(complaintRow?.resolved_cnt),
      reopened: num(complaintRow?.reopened_cnt),
      avgResolutionHours:
        complaintRow?.avg_hours === null || complaintRow?.avg_hours === undefined
          ? null
          : Math.round(num(complaintRow.avg_hours) * 10) / 10,
      perClient: complaintList,
    };

    // ---- Activity history: only events the system really timestamps ----

  // ---- Activity history: only events the system really timestamps ----
  type Entry = {
    at: string;
    type: 'activity' | 'task' | 'complaint';
    title: string;
    detail: string;
    leadId: number | null;
    leadName: string | null;
  };
  const timeline: Entry[] = [];

  if (timelineType === 'all' || timelineType === 'activity') {
    const notes = queryAll<Record<string, unknown>>(
      `SELECT a.id, a.note, a.created_at, a.lead_id, l.name AS lead_name
         FROM activity_log a JOIN leads l ON l.id = a.lead_id
        WHERE a.author_id = ? AND l.deleted_at IS NULL
          AND date(a.created_at) >= date(?) AND date(a.created_at) <= date(?)
        ORDER BY a.created_at DESC LIMIT 200`,
      [employeeId, from, to]
    );
    for (const row of notes) {
      timeline.push({
        at: String(row.created_at || ''),
        type: 'activity',
        title: 'Note added',
        detail: String(row.note || ''),
        leadId: num(row.lead_id),
        leadName: row.lead_name ? String(row.lead_name) : null,
      });
    }
  }

  if (timelineType === 'all' || timelineType === 'task') {
    const taskRows = queryAll<Record<string, unknown>>(
      `SELECT t.id, t.title, t.status, t.created_at, t.completed_at, t.lead_id,
              l.name AS lead_name
         FROM tasks t LEFT JOIN leads l ON l.id = t.lead_id
        WHERE t.assigned_to = ?
          AND ((date(t.created_at) >= date(?) AND date(t.created_at) <= date(?))
            OR (t.completed_at IS NOT NULL AND date(t.completed_at) >= date(?)
                AND date(t.completed_at) <= date(?)))
        ORDER BY COALESCE(t.completed_at, t.created_at) DESC LIMIT 200`,
      [employeeId, from, to, from, to]
    );
    for (const row of taskRows) {
      if (row.completed_at && dateInRange(String(row.completed_at), from, to)) {
        timeline.push({
          at: String(row.completed_at),
          type: 'task',
          title: 'Task completed',
          detail: String(row.title || ''),
          leadId: row.lead_id ? num(row.lead_id) : null,
          leadName: row.lead_name ? String(row.lead_name) : null,
        });
      }
      if (row.created_at && dateInRange(String(row.created_at), from, to)) {
        timeline.push({
          at: String(row.created_at),
          type: 'task',
          title: 'Task created',
          detail: String(row.title || ''),
          leadId: row.lead_id ? num(row.lead_id) : null,
          leadName: row.lead_name ? String(row.lead_name) : null,
        });
      }
    }
  }

  if (timelineType === 'all' || timelineType === 'complaint') {
    const eventLabel: Record<string, string> = {
      opened: 'Complaint opened',
      closed: 'Complaint resolved',
      reopened: 'Complaint reopened',
      reassigned: 'Complaint reassigned',
    };
    const eventRows = queryAll<Record<string, unknown>>(
      `SELECT e.event_type, e.note, e.created_at, l.id AS lead_id,
              l.name AS lead_name, c.id AS complaint_id
         FROM complaint_events e
         JOIN complaints c ON c.id = e.complaint_id
         JOIN leads l ON l.id = c.lead_id
        WHERE c.assigned_to = ? AND l.deleted_at IS NULL
          AND date(e.created_at) >= date(?) AND date(e.created_at) <= date(?)
        ORDER BY e.created_at DESC LIMIT 200`,
      [employeeId, from, to]
    );
    for (const row of eventRows) {
      timeline.push({
        at: String(row.created_at || ''),
        type: 'complaint',
        title: eventLabel[String(row.event_type)] || 'Complaint event',
        detail: String(row.note || `Complaint #${num(row.complaint_id)}`),
        leadId: num(row.lead_id),
        leadName: row.lead_name ? String(row.lead_name) : null,
      });
    }
  }

  timeline.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  return {
    employee: {
      id: num(employee.id),
      name: String(employee.name || ''),
      email: String(employee.email || ''),
      role: String(employee.role || 'employee'),
      created_at: String(employee.created_at || ''),
    },
    range: { from, to, previousFrom: range.previousFrom, previousTo: range.previousTo, granularity: range.granularity },
    summary: metrics || null,
    statusCounts,
    trend,
    complaints,
    timeline: timeline.slice(0, 200),
    timelineFilters: { type: timelineType, from, to },
  };
}

// --------------------------------------------------------------------------
// CLIENT ANALYTICS CENTER — lifecycle, growth, status, distribution
// --------------------------------------------------------------------------

interface ClientFilters {
  status?: string;
  employeeId?: number;
  source?: string;
  search: string;
  granularity?: Granularity;
  page: number;
  pageSize: number;
}

function buildClients(range: AnalyticsRange, filters: ClientFilters) {
  const { from, to, previousFrom, previousTo } = range;
  const granularity = filters.granularity || range.granularity;
  const scopedRange: AnalyticsRange = { ...range, granularity };

  // ---- Filter predicates (validated values only, parameterised) ----
  const where: string[] = ['l.deleted_at IS NULL'];
  const params: unknown[] = [];
  if (filters.status && (LEAD_STATUSES as readonly string[]).includes(filters.status)) {
    where.push('l.status = ?');
    params.push(filters.status);
  }
  if (filters.employeeId) {
    where.push(`(l.assigned_to = ? OR EXISTS (
      SELECT 1 FROM lead_co_assignments ca WHERE ca.lead_id = l.id AND ca.user_id = ?))`);
    params.push(filters.employeeId, filters.employeeId);
  }
  if (filters.source) {
    where.push(`COALESCE(NULLIF(TRIM(l.source), ''), 'Unknown') = ?`);
    params.push(filters.source);
  }
  const search = filters.search.trim();
  if (search) {
    where.push('(l.name LIKE ? OR l.email LIKE ? OR COALESCE(l.company, "") LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  const whereSql = ` WHERE ${where.join(' AND ')}`;
  const count = (extra = '', extraParams: unknown[] = []) =>
    num(
      queryOne(`SELECT COUNT(*) AS cnt FROM leads l${whereSql}${extra}`, [
        ...params,
        ...extraParams,
      ])?.cnt
    );

  const total = count();
  const inPeriod = (column: string) =>
    count(` AND date(l.${column}) >= date(?) AND date(l.${column}) <= date(?)`, [from, to]);
  const newClients = inPeriod('created_at');
  const newClientsPrev = count(
    ' AND date(l.created_at) >= date(?) AND date(l.created_at) <= date(?)',
    [previousFrom, previousTo]
  );
  const active = count(
    ` AND l.status IN (${OPEN_STATUSES.map(() => '?').join(',')})`,
    [...OPEN_STATUSES]
  );
  const completed = count(" AND l.status = 'Closed Won'");
  const dropped = count(" AND l.status = 'Closed Lost'");
  const unassigned = count(' AND l.assigned_to IS NULL');
  const stock = clientStock();
  const staffCount = num(
    queryOne("SELECT COUNT(*) AS cnt FROM users WHERE role IN ('admin','employee')")?.cnt
  );

  // ---- Growth series (new vs removed vs net, in the chosen granularity) ----
  const growthNew = bucketed(
    scopedRange,
    `SELECT ${bucketExpr('l.created_at', granularity)} AS k, COUNT(*) AS v
       FROM leads l${whereSql}
        AND date(l.created_at) >= date(?) AND date(l.created_at) <= date(?)
      GROUP BY k`,
    [...params, from, to],
    'new'
  ) as Array<{ key: string; label: string; new: number }>;
  const growthDeleted = bucketed(
    scopedRange,
    `SELECT ${bucketExpr('l.deleted_at', granularity)} AS k, COUNT(*) AS v
       FROM leads l WHERE l.deleted_at IS NOT NULL${
         where.length > 1 ? ` AND ${where.slice(1).join(' AND ')}` : ''
       }
        AND date(l.deleted_at) >= date(?) AND date(l.deleted_at) <= date(?)
      GROUP BY k`,
    [...params, from, to],
    'deleted'
  ) as Array<{ key: string; label: string; deleted: number }>;
  const growth = growthNew.map((row, index) => {
    const removed = growthDeleted[index]?.deleted || 0;
    return { key: row.key, label: row.label, new: row.new, deleted: removed, net: row.new - removed };
  });

  // ---- KPI model (scoped to the active filters) ----
  // Total as of the end of the previous period: created before then and not
  // yet deleted then - an exact historical snapshot, not an estimate.
  const totalAsOfPrev = num(
    queryOne(
      `SELECT COUNT(*) AS cnt FROM leads l
        WHERE ${where.length > 1 ? where.slice(1).join(' AND ') : '1 = 1'}
          AND date(l.created_at) <= date(?)
          AND (l.deleted_at IS NULL OR date(l.deleted_at) > date(?))`,
      [...params, previousTo, previousTo] as never[]
    )?.cnt
  );
  const kpis: Kpi[] = [
    kpi('total_clients', 'Total clients', total, 'Clients matching the current filters (soft-deleted excluded).', {
      previous: totalAsOfPrev,
    }),
    kpi('new_clients', 'New clients', newClients, `Clients created between ${from} and ${to}.`, {
      kind: 'flow',
      tone: 'positive',
      previous: newClientsPrev,
      series: growth.map((r) => ({ label: r.label, value: r.new })),
    }),
    kpi('active_clients', 'Active clients', active, 'Clients in an open stage right now.', { tone: 'info' }),
    kpi('completed_clients', 'Completed clients', completed, 'Clients in status Closed Won right now.', {
      tone: 'positive',
    }),
    kpi('dropped_clients', 'Dropped clients', dropped, 'Clients in status Closed Lost right now.', {
      tone: 'negative',
    }),
    kpi('completion_rate', 'Completion rate', pct(completed, total), 'Completed ÷ all matching clients.', {
      tone: pct(completed, total) >= 50 ? 'positive' : 'neutral',
    }),
    kpi('drop_rate', 'Drop rate', pct(dropped, total), 'Dropped ÷ all matching clients.', {
      tone: dropped > 0 ? 'warning' : 'positive',
    }),
    kpi('growth_rate', 'Client growth', delta(newClients, newClientsPrev), 'Change in new clients vs the previous period (%).', {
      kind: 'flow',
      tone: (delta(newClients, newClientsPrev) ?? 0) >= 0 ? 'positive' : 'negative',
    }),
    kpi('per_employee', 'Clients / employee', Math.round((total / Math.max(1, staffCount)) * 10) / 10, 'Matching clients ÷ staff count.', {
      tone: 'info',
    }),
    kpi('unassigned', 'Unassigned', unassigned, 'Matching clients with no owner yet.', {
      tone: unassigned > 0 ? 'warning' : 'positive',
    }),
  ];

  // ---- Lifecycle funnel (current stage distribution + step share) ----
  const stageCounts = queryAll<{ status: string; cnt: number }>(
    `SELECT l.status, COUNT(*) AS cnt FROM leads l${whereSql} GROUP BY l.status`,
    params as never[]
  );
  const stageCount = new Map(stageCounts.map((row) => [row.status, num(row.cnt)]));
  let previousStage: number | null = null;
  const lifecycle = LEAD_STATUSES.map((status) => {
    const countAtStage = stageCount.get(status) || 0;
    const stepPct = previousStage && previousStage > 0 ? pct(countAtStage, previousStage) : null;
    previousStage = countAtStage;
    return {
      status,
      count: countAtStage,
      sharePct: pct(countAtStage, total),
      stepPct,
    };
  });
  const statusDistribution = lifecycle
    .map((row) => ({ status: row.status, count: row.count }))
    .filter((row) => row.count > 0);

  // ---- Sources + handler distribution ----
  const sources = queryAll<{ source: string; cnt: number }>(
    `SELECT COALESCE(NULLIF(TRIM(l.source), ''), 'Unknown') AS source, COUNT(*) AS cnt
       FROM leads l${whereSql} GROUP BY 1 ORDER BY cnt DESC`,
    params as never[]
  ).map((row) => ({ source: row.source, count: num(row.cnt), sharePct: pct(num(row.cnt), total) }));

  const handlerRows = queryAll<Record<string, unknown>>(
    `SELECT u.id, u.name, COUNT(*) AS assigned,
            SUM(CASE WHEN l.status IN (${OPEN_STATUSES.map(() => '?').join(',')}) THEN 1 ELSE 0 END) AS active,
            SUM(CASE WHEN l.status = 'Closed Won' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN l.status = 'Closed Lost' THEN 1 ELSE 0 END) AS dropped
       FROM users u
       JOIN leads l ON (l.assigned_to = u.id OR EXISTS (
         SELECT 1 FROM lead_co_assignments ca WHERE ca.lead_id = l.id AND ca.user_id = u.id))
       WHERE u.role IN ('admin','employee') AND l.deleted_at IS NULL${
         where.length > 1 ? ` AND ${where.slice(1).join(' AND ')}` : ''
       }
      GROUP BY u.id ORDER BY assigned DESC`,
    [...OPEN_STATUSES, ...params] as never[]
  );
  const handlers = handlerRows.map((row) => ({
    id: num(row.id),
    name: String(row.name || ''),
    assigned: num(row.assigned),
    active: num(row.active),
    completed: num(row.completed),
    dropped: num(row.dropped),
  }));
  if (unassigned > 0) {
    handlers.push({
      id: 0,
      name: 'Unassigned',
      assigned: unassigned,
      active: num(
        queryOne(
          `SELECT COUNT(*) AS cnt FROM leads l WHERE l.deleted_at IS NULL AND l.assigned_to IS NULL
             AND l.status IN (${OPEN_STATUSES.map(() => '?').join(',')})${
             where.length > 1 ? ` AND ${where.slice(1).join(' AND ')}` : ''
           }`,
          [...OPEN_STATUSES, ...params] as never[]
        )?.cnt
      ),
      completed: 0,
      dropped: 0,
    });
  }

  // ---- Paginated client list (only the fields the table renders) ----
  const pageSize = Math.min(100, Math.max(5, filters.pageSize || 25));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, filters.page || 1), totalPages);
  const rows = queryAll<Record<string, unknown>>(
    `SELECT l.id, l.name, l.email, l.phone, l.company, l.region, l.source, l.status,
            l.priority, l.estimated_value, l.assigned_to, l.created_at, l.updated_at,
            u.name AS assigned_to_name
       FROM leads l LEFT JOIN users u ON u.id = l.assigned_to
       ${whereSql}
      ORDER BY l.created_at DESC
      LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize] as never[]
  ).map((row) => ({
    id: num(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    company: row.company ? String(row.company) : null,
    region: String(row.region || ''),
    source: String(row.source || 'Unknown'),
    status: String(row.status || 'New'),
    priority: row.priority ? String(row.priority) : null,
    estimatedValue: num(row.estimated_value),
    assignedTo: row.assigned_to ? num(row.assigned_to) : null,
    assignedToName: row.assigned_to_name ? String(row.assigned_to_name) : null,
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  }));

  return {
    range: { from, to, previousFrom, previousTo, days: range.days, granularity },
    kpis,
    lifecycle,
    statusDistribution,
    growth,
    sources,
    handlers,
    rows: { items: rows, total, page, pageSize, totalPages },
    filters: {
      status: filters.status || null,
      employeeId: filters.employeeId || null,
      source: filters.source || null,
      search: search || null,
      granularity,
    },
  };
}

// --------------------------------------------------------------------------
// INDIVIDUAL CLIENT PROFILE — journey, activity, complaints, assignment
// --------------------------------------------------------------------------

function buildClientDetail(leadId: number) {
  const client = queryOne<Record<string, unknown>>(
    `SELECT l.*, u.name AS assigned_to_name, u.email AS assigned_to_email
       FROM leads l LEFT JOIN users u ON u.id = l.assigned_to
      WHERE l.id = ? AND l.deleted_at IS NULL`,
    [leadId]
  );
  if (!client) return null;

  // ---- Activity (client notes / system events) ----
  const activity = queryAll<Record<string, unknown>>(
    `SELECT a.id, a.note, a.type, a.created_at, a.lead_id,
            COALESCE(a.author_name, u.name) AS author_name,
            COALESCE(a.author_role, u.role) AS author_role
       FROM activity_log a JOIN users u ON u.id = a.author_id
      WHERE a.lead_id = ? ORDER BY a.created_at DESC LIMIT 100`,
    [leadId]
  ).map((row) => ({
    id: num(row.id),
    at: String(row.created_at || ''),
    author: String(row.author_name || ''),
    authorRole: row.author_role ? String(row.author_role) : null,
    type: String(row.type || 'note'),
    note: String(row.note || ''),
  }));

  // ---- Tasks ----
  const tasks = queryAll<Record<string, unknown>>(
    `SELECT t.id, t.title, t.status, t.priority, t.due_date, t.created_at, t.completed_at
       FROM tasks t WHERE t.lead_id = ?
      ORDER BY CASE WHEN t.status != 'completed' THEN 0 ELSE 1 END, t.due_date ASC`,
    [leadId]
  ).map((row) => ({
    id: num(row.id),
    title: String(row.title || ''),
    status: String(row.status || 'pending'),
    priority: String(row.priority || 'medium'),
    dueDate: String(row.due_date || ''),
    createdAt: String(row.created_at || ''),
    completedAt: row.completed_at ? String(row.completed_at) : null,
  }));

  // ---- Meetings ----
  const meetings = queryAll<Record<string, unknown>>(
    `SELECT id, title, meeting_date, start_time, status, created_at
       FROM meetings WHERE lead_id = ? ORDER BY meeting_date DESC, start_time DESC LIMIT 50`,
    [leadId]
  ).map((row) => ({
    id: num(row.id),
    title: String(row.title || ''),
    date: String(row.meeting_date || ''),
    time: String(row.start_time || ''),
    status: String(row.status || 'scheduled'),
    createdAt: String(row.created_at || ''),
  }));

  // ---- Complaints with their full lifecycle events ----
  const complaintRows = queryAll<Record<string, unknown>>(
    `SELECT c.id, c.status, c.created_at, c.resolved_at, c.reopened_count, c.updated_at,
            u.name AS handler
       FROM complaints c LEFT JOIN users u ON u.id = c.assigned_to
      WHERE c.lead_id = ? ORDER BY c.created_at DESC`,
    [leadId]
  );
  const complaints = complaintRows.map((row) => {
    const events = queryAll<Record<string, unknown>>(
      `SELECT e.event_type, e.note, e.created_at, e.from_status, e.to_status,
              actor.name AS actor_name
         FROM complaint_events e LEFT JOIN users actor ON actor.id = e.actor_user_id
        WHERE e.complaint_id = ? ORDER BY e.created_at ASC`,
      [num(row.id)]
    ).map((event) => ({
      type: String(event.event_type || ''),
      note: event.note ? String(event.note) : null,
      at: String(event.created_at || ''),
      fromStatus: event.from_status ? String(event.from_status) : null,
      toStatus: event.to_status ? String(event.to_status) : null,
      actor: event.actor_name ? String(event.actor_name) : null,
    }));
    const messages = num(
      queryOne('SELECT COUNT(*) AS cnt FROM complaint_messages WHERE complaint_id = ?', [
        num(row.id),
      ])?.cnt
    );
    const openedAt = String(row.created_at || '');
    const resolvedAt = row.resolved_at ? String(row.resolved_at) : null;
    return {
      id: num(row.id),
      status: String(row.status || 'Active'),
      handler: row.handler ? String(row.handler) : null,
      openedAt,
      resolvedAt,
      reopened: num(row.reopened_count),
      messageCount: messages,
      resolutionHours:
        openedAt && resolvedAt
          ? Math.round(
              ((new Date(resolvedAt).getTime() - new Date(openedAt).getTime()) / 3600000) * 10
            ) / 10
          : null,
      events,
    };
  });

  // ---- Assignment: current owners + every recorded reassignment event ----
  const owners = queryAll<Record<string, unknown>>(
    `SELECT u.id, u.name, u.email,
            CASE WHEN l.assigned_to = u.id THEN 1 ELSE 0 END AS is_primary
       FROM leads l
       JOIN users u ON u.id = l.assigned_to
        OR EXISTS (SELECT 1 FROM lead_co_assignments ca
                    WHERE ca.lead_id = l.id AND ca.user_id = u.id)
      WHERE l.id = ?`,
    [leadId]
  ).map((row) => ({
    id: num(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    isPrimary: num(row.is_primary) === 1,
  }));
  const assignmentHistory = queryAll<Record<string, unknown>>(
    `SELECT e.event_type, e.note, e.created_at, f.name AS from_name, t.name AS to_name
       FROM complaint_events e
       JOIN complaints c ON c.id = e.complaint_id
       LEFT JOIN users f ON f.id = e.from_assignee
       LEFT JOIN users t ON t.id = e.to_assignee
      WHERE c.lead_id = ? AND e.event_type = 'reassigned'
      ORDER BY e.created_at DESC`,
    [leadId]
  ).map((row) => ({
    at: String(row.created_at || ''),
    from: row.from_name ? String(row.from_name) : 'Unassigned',
    to: row.to_name ? String(row.to_name) : 'Unassigned',
    note: row.note ? String(row.note) : null,
  }));

  // ---- Client journey: every genuinely timestamped lifecycle event ----
  type JourneyEntry = { at: string; type: string; title: string; detail: string };
  const journey: JourneyEntry[] = [
    {
      at: String(client.created_at || ''),
      type: 'created',
      title: 'Client record created',
      detail: `Source: ${String(client.source || 'Unknown')}`,
    },
  ];
  for (const entry of activity) {
    journey.push({
      at: entry.at,
      type: 'activity',
      title: `Note by ${entry.author}`,
      detail: entry.note,
    });
  }
  for (const task of tasks) {
    journey.push({
      at: task.createdAt,
      type: 'task',
      title: 'Task created',
      detail: task.title,
    });
    if (task.completedAt) {
      journey.push({
        at: task.completedAt,
        type: 'task',
        title: 'Task completed',
        detail: task.title,
      });
    }
  }
  for (const meeting of meetings) {
    journey.push({
      at: meeting.createdAt,
      type: 'meeting',
      title: `Meeting ${meeting.status}`,
      detail: `${meeting.title} · ${meeting.date} ${meeting.time}`.trim(),
    });
  }
  const complaintLabel: Record<string, string> = {
    opened: 'Complaint opened',
    closed: 'Complaint resolved',
    reopened: 'Complaint reopened',
    reassigned: 'Complaint reassigned',
  };
  for (const complaint of complaints) {
    for (const event of complaint.events) {
      journey.push({
        at: event.at,
        type: 'complaint',
        title: complaintLabel[event.type] || 'Complaint event',
        detail: event.note || `Complaint #${complaint.id}`,
      });
    }
  }
  journey.sort((a, b) => (a.at > b.at ? 1 : a.at < b.at ? -1 : 0));

  return {
    client: {
      id: num(client.id),
      name: String(client.name || ''),
      email: String(client.email || ''),
      phone: String(client.phone || ''),
      company: client.company ? String(client.company) : null,
      region: String(client.region || ''),
      source: String(client.source || 'Unknown'),
      status: String(client.status || 'New'),
      priority: client.priority ? String(client.priority) : null,
      estimatedValue: num(client.estimated_value),
      assignedTo: client.assigned_to ? num(client.assigned_to) : null,
      assignedToName: client.assigned_to_name ? String(client.assigned_to_name) : null,
      assignedToEmail: client.assigned_to_email ? String(client.assigned_to_email) : null,
      message: client.message ? String(client.message) : null,
      createdAt: String(client.created_at || ''),
      updatedAt: String(client.updated_at || ''),
    },
    journey: journey.slice(0, 200),
    activity,
    tasks,
    meetings,
    complaints,
    assignment: { owners, history: assignmentHistory },
  };
}

/** True when a timestamp's calendar day falls inside [from, to]. */
function dateInRange(timestamp: string, from: string, to: string): boolean {
  const day = String(timestamp).slice(0, 10);
  return day >= from && day <= to;
}

// --------------------------------------------------------------------------
// ROUTES — admin only; employees keep using their scoped dashboard endpoints
// --------------------------------------------------------------------------

function fail(res: Response, error: unknown, message: string): void {
  console.error('[analytics]', error);
  res.status(500).json({ error: message });
}

function intParam(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function registerAnalyticsRoutes(app: Express): void {
  // The dashboard endpoints refresh Supabase-owned assignments before reading,
  // so analytics must do the same to stay a single source of truth.
  const syncMirror = async (): Promise<void> => {
    if (supabasePersistenceEnabled()) await syncSupabaseLeadAssignmentsToSqlite();
  };

  app.get('/api/analytics/overview', authenticateToken, requireAdmin, async (req, res) => {
    try {
      await syncMirror();
      res.json(buildOverview(readRange(req.query)));
    } catch (error) {
      fail(res, error, 'Unable to load the business overview.');
    }
  });

  app.get('/api/analytics/complaints', authenticateToken, requireAdmin, async (req, res) => {
    try {
      res.json(buildComplaints(readRange(req.query)));
    } catch (error) {
      fail(res, error, 'Unable to load complaint analytics.');
    }
  });

  app.get('/api/analytics/employees', authenticateToken, requireAdmin, async (req, res) => {
    try {
      await syncMirror();
      const search = typeof req.query.search === 'string' ? req.query.search : '';
      res.json(buildEmployees(readRange(req.query), search));
    } catch (error) {
      fail(res, error, 'Unable to load employee analytics.');
    }
  });

  app.get('/api/analytics/employees/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
      await syncMirror();
      const employeeId = intParam(req.params.id, 0);
      if (!employeeId) {
        res.status(400).json({ error: 'Invalid employee id' });
        return;
      }
      const allowed: TimelineType[] = ['all', 'activity', 'task', 'complaint'];
      const rawType = typeof req.query.type === 'string' ? req.query.type : 'all';
      const type = (allowed as string[]).includes(rawType) ? (rawType as TimelineType) : 'all';
      const detail = buildEmployeeDetail(
        employeeId,
        readRange(req.query),
        type,
        typeof req.query.from === 'string' ? req.query.from : '',
        typeof req.query.to === 'string' ? req.query.to : ''
      );
      if (!detail) {
        res.status(404).json({ error: 'Employee not found' });
        return;
      }
      res.json(detail);
    } catch (error) {
      fail(res, error, 'Unable to load the employee profile.');
    }
  });

  app.get('/api/analytics/clients', authenticateToken, requireAdmin, async (req, res) => {
    try {
      await syncMirror();
      const rawGranularity = typeof req.query.granularity === 'string' ? req.query.granularity : '';
      const granularity = (['day', 'week', 'month'] as string[]).includes(rawGranularity)
        ? (rawGranularity as Granularity)
        : undefined;
      res.json(
        buildClients(readRange(req.query), {
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          employeeId:
            req.query.employeeId !== undefined ? intParam(req.query.employeeId, 0) : undefined,
          source: typeof req.query.source === 'string' ? req.query.source : undefined,
          search: typeof req.query.search === 'string' ? req.query.search : '',
          granularity,
          page: intParam(req.query.page, 1),
          pageSize: intParam(req.query.pageSize, 25),
        })
      );
    } catch (error) {
      fail(res, error, 'Unable to load client analytics.');
    }
  });

  app.get('/api/analytics/clients/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
      const leadId = intParam(req.params.id, 0);
      if (!leadId) {
        res.status(400).json({ error: 'Invalid client id' });
        return;
      }
      const detail = buildClientDetail(leadId);
      if (!detail) {
        res.status(404).json({ error: 'Client not found' });
        return;
      }
      res.json(detail);
    } catch (error) {
      fail(res, error, 'Unable to load the client profile.');
    }
  });
}









