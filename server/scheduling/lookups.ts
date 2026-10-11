import { queryAll } from '../db.js';
import { MeetingAssignee, SchedulableClient, SchedulingActor } from './types.js';
import { requireActor } from './access.js';
import { todayLocalIso } from './time.js';

/**
 * Read-only lookups that populate the scheduling UI pickers. These never expose
 * credentials and always respect the caller's access scope.
 */

/** Accounts that can be assigned to a meeting (employees + admins). */
export function list_assignable_users(): MeetingAssignee[] {
  return queryAll<MeetingAssignee>(
    'SELECT id, name, email, role FROM users ORDER BY role ASC, name ASC'
  );
}

/**
 * Clients/leads the actor may schedule against. Admins see all, employees see
 * the ones they own or co-own.
 */
export function list_schedulable_clients(
  actor: SchedulingActor,
  search?: string
): SchedulableClient[] {
  requireActor(actor);

  const where = ['l.deleted_at IS NULL'];
  const params: any[] = [];

  if (actor.role !== 'admin') {
    where.push(
      '(l.assigned_to = ? OR EXISTS (SELECT 1 FROM lead_co_assignments c WHERE c.lead_id = l.id AND c.user_id = ?))'
    );
    params.push(actor.id, actor.id);
  }

  const term = (search ?? '').trim().toLowerCase();
  if (term) {
    where.push("(LOWER(l.name) LIKE ? OR LOWER(COALESCE(l.company, '')) LIKE ?)");
    const like = `%${term}%`;
    params.push(like, like);
  }

  return queryAll<SchedulableClient>(
    `SELECT l.id, l.name, l.company, l.email, l.status
     FROM leads l
     WHERE ${where.join(' AND ')}
     ORDER BY l.created_at DESC
     LIMIT 200`,
    params
  );
}

/**
 * Distinct clients the actor currently has meetings with — used by the
 * chatbot's "which clients am I handling?" answer.
 */
export function list_meeting_clients(
  actor: SchedulingActor,
  options: { upcomingOnly?: boolean } = {}
): SchedulableClient[] {
  requireActor(actor);

  const where = ['m.lead_id IS NOT NULL', "m.status != 'cancelled'"];
  const params: any[] = [actor.id];

  // Compare against the local business date rather than SQLite's UTC date() so
  // "upcoming" matches what the employee sees on their calendar.
  if (options.upcomingOnly) {
    where.push('m.meeting_date >= ?');
    params.push(todayLocalIso());
  }

  return queryAll<SchedulableClient>(
    `SELECT DISTINCT l.id, l.name, l.company, l.email, l.status
     FROM meetings m
     JOIN leads l ON l.id = m.lead_id
     WHERE ${where.join(' AND ')}
       AND EXISTS (SELECT 1 FROM meeting_participants mp WHERE mp.meeting_id = m.id AND mp.user_id = ?)
     ORDER BY l.name ASC`,
    params
  );
}
