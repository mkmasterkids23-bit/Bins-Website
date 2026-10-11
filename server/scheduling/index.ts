/**
 * ==========================================
 * SCHEDULING SERVICE LAYER (barrel)
 * ==========================================
 * The eight named actions plus supporting lookups:
 *
 *   get_my_meetings        get_client_meetings    create_meeting
 *   update_meeting         cancel_meeting         assign_employee
 *   get_employee_schedule  send_meeting_reminder
 *
 * The chatbot and the REST routes BOTH import from here, so the AI can never
 * reach the database without passing the same permission checks a UI request
 * goes through. Security model:
 *  - Admins see and manage every meeting.
 *  - Employees only ever see meetings they are assigned to via
 *    meeting_participants; a meeting they were not assigned to is invisible to
 *    them and never returned by a read or mutated by a write.
 */

export * from './types.js';
export * from './time.js';
export * from './access.js';
export * from './store.js';
export * from './readActions.js';
export * from './writeActions.js';
export * from './reminders.js';
export * from './lookups.js';
