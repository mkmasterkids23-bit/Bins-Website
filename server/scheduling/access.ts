import { queryOne } from '../db.js';
import { SchedulingActor, SchedulingError } from './types.js';

/**
 * Permission rules for the scheduling subsystem.
 *
 * Every action in ./actions.ts calls into these guards, so authorization is
 * enforced at the service boundary rather than trusting the caller. The chatbot
 * and the REST routes share this single path.
 */

export function requireActor(actor: SchedulingActor): SchedulingActor {
  if (!actor || typeof actor.id !== 'number') {
    throw new SchedulingError('Authentication required', 401);
  }
  return actor;
}

export function isAdmin(actor: SchedulingActor): boolean {
  return actor.role === 'admin';
}

/**
 * The scheduling equivalent of the CRM's lead ownership rule: a lead has one
 * primary owner plus any website-type co-owners.
 */
export function canAccessLead(
  actor: SchedulingActor,
  leadId: number,
  assignedTo: number | null | undefined
): boolean {
  if (isAdmin(actor)) return true;
  if (assignedTo === actor.id) return true;
  return Boolean(
    queryOne('SELECT id FROM lead_co_assignments WHERE lead_id = ? AND user_id = ?', [
      leadId,
      actor.id,
    ])
  );
}

/**
 * Can this actor see the meeting at all?
 * Admin: always. Employee: only when assigned via meeting_participants.
 */
export function canAccessMeeting(actor: SchedulingActor, meetingId: number): boolean {
  requireActor(actor);
  if (isAdmin(actor)) return true;
  return Boolean(
    queryOne('SELECT id FROM meeting_participants WHERE meeting_id = ? AND user_id = ?', [
      meetingId,
      actor.id,
    ])
  );
}

export function assertCanAccessMeeting(actor: SchedulingActor, meetingId: number): void {
  if (!canAccessMeeting(actor, meetingId)) {
    // 404 rather than 403 so an employee cannot probe for the existence of
    // meetings they were not assigned to.
    throw new SchedulingError('Meeting not found', 404);
  }
}

/** Minimal shape needed to decide whether an actor may change a meeting. */
export interface MeetingOwnership {
  id: number;
  created_by: number;
}

/**
 * Can this actor change (edit / reschedule / cancel / reassign) the meeting?
 *
 *  - Admin  : yes, always.
 *  - Employee: only a meeting they created themselves. Attendees they were
 *    merely added to stay read-only, which keeps "someone else's meeting" out
 *    of their reach while still letting everyone schedule their own work.
 */
export function canModifyMeeting(
  actor: SchedulingActor,
  meeting: MeetingOwnership
): boolean {
  requireActor(actor);
  if (isAdmin(actor)) return true;
  return Number(meeting.created_by) === Number(actor.id);
}

export function assertCanModifyMeeting(
  actor: SchedulingActor,
  meeting: MeetingOwnership
): void {
  assertCanAccessMeeting(actor, meeting.id);
  if (!canModifyMeeting(actor, meeting)) {
    throw new SchedulingError(
      'Only the admin who created this meeting (or any admin) can change it',
      403
    );
  }
}

/** Any signed-in user may schedule; the service forces them onto the meeting. */
export function assertCanCreateMeeting(actor: SchedulingActor): void {
  requireActor(actor);
}
