/**
 * Shared types for the scheduling & meeting management subsystem.
 */

export type MeetingStatus = 'scheduled' | 'completed' | 'cancelled';

/**
 * The authenticated principal performing a scheduling action. Every service
 * action takes one of these — the chatbot and the REST routes alike — so
 * authorization can never be skipped.
 */
export interface SchedulingActor {
  id: number;
  name?: string;
  email?: string;
  // Mirrors the `users.role` set. 'client' accounts exist for the client-facing
  // portal; the scheduling services treat them like any non-admin principal,
  // so they are narrowed to 'employee' wherever admin-only access is checked.
  role: 'admin' | 'employee' | 'client';
}

export interface CreateMeetingInput {
  leadId?: number | null;
  title: string;
  purpose?: string | null;
  notes?: string | null;
  location?: string | null;
  /** YYYY-MM-DD, local business date */
  meetingDate: string;
  /** HH:MM in 24h form */
  startTime: string;
  /** HH:MM in 24h form, optional */
  endTime?: string | null;
  employeeIds?: number[];
  /** Minutes before the start time; defaults to 60 (one hour before). */
  reminderOffsetMinutes?: number;
  /** Multiple notification offsets, in minutes before start. */
  reminderOffsetsMinutes?: number[];
}

export interface UpdateMeetingInput {
  leadId?: number | null;
  employeeIds?: number[];
  title?: string;
  purpose?: string | null;
  notes?: string | null;
  location?: string | null;
  meetingDate?: string;
  startTime?: string;
  endTime?: string | null;
  status?: 'scheduled' | 'completed';
  reminderOffsetMinutes?: number;
  reminderOffsetsMinutes?: number[];
}

/** A user account that can be attached to a meeting. */
export interface MeetingAssignee {
  id: number;
  name: string;
  email: string;
  role: string;
}

/** A client/lead that a meeting can be linked to. */
export interface SchedulableClient {
  id: number;
  name: string;
  company: string | null;
  email: string;
  status: string;
}

/** The API/chatbot shape of a meeting, with its assigned employees resolved. */
export interface MeetingView {
  id: number;
  lead_id: number | null;
  lead_name: string | null;
  lead_company: string | null;
  lead_email: string | null;
  lead_status: string | null;
  title: string;
  purpose: string | null;
  notes: string | null;
  location: string | null;
  meeting_date: string;
  start_time: string;
  end_time: string | null;
  status: MeetingStatus;
  cancellation_reason: string | null;
  reminder_offset_minutes: number;
  reminder_offsets_minutes: number[];
  /** UTC stamp the reminder fires at (start minus the offset). */
  reminder_at: string;
  reminder_time_label: string;
  created_by: number;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
  employee_ids: number[];
  employees: MeetingAssignee[];
  reminder_status: string | null;
  reminder_sent_at: string | null;
}

/** Raw joined row read out of SQLite before it is mapped to a MeetingView. */
export interface MeetingRow {
  id: number;
  lead_id: number | null;
  title: string;
  purpose: string | null;
  notes: string | null;
  location: string | null;
  meeting_date: string;
  start_time: string;
  end_time: string | null;
  status: MeetingStatus;
  cancellation_reason: string | null;
  reminder_offset_minutes: number;
  reminder_offsets_minutes: string;
  created_by: number;
  created_at: string;
  updated_at: string;
  lead_name?: string | null;
  lead_company?: string | null;
  lead_email?: string | null;
  lead_status?: string | null;
  created_by_name?: string | null;
}

/** Thrown by the service layer; carries the HTTP status the route should use. */
export class SchedulingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'SchedulingError';
    this.status = status;
  }
}
