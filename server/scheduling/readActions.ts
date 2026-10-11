import { queryAll, queryOne } from '../db.js';
import { MeetingRow, MeetingView, SchedulingActor, SchedulingError } from './types.js';
import { canAccessLead, requireActor } from './access.js';
import { MEETING_SELECT, toMeetingView } from './store.js';

/**
 * ==========================================
 * ACTION: get_my_meetings
 * ==========================================
 * Meetings the actor is allowed to see.
 *  - Employee -> only the meetings they are assigned to.
 *  - Admin    -> every meeting, optionally filtered to one employee.
 *
 * This is the single read used by the calendar UI, the "today"/"tomorrow"
 * dashboards and the chatbot, so scoping cannot drift between them.
 */
export function get_my_meetings(
  actor: SchedulingActor,
  options: {
    from?: string;
    to?: string;
    employeeId?: number;
    leadId?: number;
    status?: string;
    limit?: number;
  } = {}
): MeetingView[] {
  requireActor(actor);

  const where: string[] = [];
  const params: any[] = [];

  // Employees are hard-scoped to their own assignments.
  if (actor.role !== 'admin') {
    where.push(
      'EXISTS (SELECT 1 FROM meeting_participants mp WHERE mp.meeting_id = m.id AND mp.user_id = ?)'
    );
    params.push(actor.id);
  } else if (options.employeeId) {
    where.push(
      'EXISTS (SELECT 1 FROM meeting_participants mp WHERE mp.meeting_id = m.id AND mp.user_id = ?)'
    );
    params.push(options.employeeId);
  }

  if (options.from) {
    where.push('m.meeting_date >= ?');
    params.push(options.from);
  }
  if (options.to) {
    where.push('m.meeting_date <= ?');
    params.push(options.to);
  }
  if (options.leadId) {
    where.push('m.lead_id = ?');
    params.push(options.leadId);
  }
  if (options.status && options.status !== 'all') {
    where.push('m.status = ?');
    params.push(options.status);
  }

  let sql =
    MEETING_SELECT +
    (where.length ? ' WHERE ' + where.join(' AND ') : '') +
    ' ORDER BY m.meeting_date ASC, m.start_time ASC, m.id ASC';
  if (options.limit) {
    sql += ' LIMIT ?';
    params.push(options.limit);
  }

  return queryAll<MeetingRow>(sql, params).map(toMeetingView);
}

/**
 * ==========================================
 * ACTION: get_client_meetings
 * ==========================================
 * Full meeting history for one client/lead. Employees only see the history of
 * clients they own or co-own, matching the lead access rules used elsewhere.
 */
export function get_client_meetings(actor: SchedulingActor, leadId: number): MeetingView[] {
  requireActor(actor);

  const lead = queryOne<{ id: number; assigned_to: number | null }>(
    'SELECT id, assigned_to FROM leads WHERE id = ?',
    [leadId]
  );
  if (!lead) throw new SchedulingError('Client not found', 404);

  if (!canAccessLead(actor, lead.id, lead.assigned_to)) {
    throw new SchedulingError('You do not have access to this client', 403);
  }

  return queryAll<MeetingRow>(
    MEETING_SELECT +
      ' WHERE m.lead_id = ? ORDER BY m.meeting_date DESC, m.start_time DESC',
    [lead.id]
  ).map(toMeetingView);
}

/**
 * ==========================================
 * ACTION: get_employee_schedule
 * ==========================================
 * One employee's calendar. Employees may only fetch their own schedule; admins
 * may fetch anyone's.
 */
export function get_employee_schedule(
  actor: SchedulingActor,
  employeeId: number,
  options: { from?: string; to?: string; includeCancelled?: boolean } = {}
): {
  employee: { id: number; name: string; email: string; role: string };
  meetings: MeetingView[];
} {
  requireActor(actor);

  if (actor.role !== 'admin' && actor.id !== Number(employeeId)) {
    throw new SchedulingError('You can only view your own schedule', 403);
  }

  const employee = queryOne<{ id: number; name: string; email: string; role: string }>(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [employeeId]
  );
  if (!employee) throw new SchedulingError('Employee not found', 404);

  const where: string[] = [
    'EXISTS (SELECT 1 FROM meeting_participants mp WHERE mp.meeting_id = m.id AND mp.user_id = ?)',
  ];
  const params: any[] = [employeeId];

  if (options.from) {
    where.push('m.meeting_date >= ?');
    params.push(options.from);
  }
  if (options.to) {
    where.push('m.meeting_date <= ?');
    params.push(options.to);
  }
  if (!options.includeCancelled) where.push("m.status != 'cancelled'");

  const meetings = queryAll<MeetingRow>(
    MEETING_SELECT +
      ' WHERE ' +
      where.join(' AND ') +
      ' ORDER BY m.meeting_date ASC, m.start_time ASC',
    params
  ).map(toMeetingView);

  return { employee, meetings };
}
