-- LeadTrack CRM core schema (InsForge / Postgres)
-- Mirrors the working CRM domain: companies, contacts, leads, tasks,
-- activity_log, notifications, plus the scheduling subsystem.
-- Identity is delegated to auth.users per InsForge convention.
-- Re-runnable: every object uses IF NOT EXISTS.
-- ============================================================================
-- LeadTrack CRM schema for InsForge (Postgres) - part 1: core CRM tables
-- ============================================================================
-- Mirrors the domain of the existing CRM: clients/leads, companies, contacts,
-- tasks, activity and notifications.
--
-- Notes:
--  * Identity is delegated to InsForge's auth.users (per InsForge convention),
--    so user columns reference auth.users(id) instead of a local users table.
--  * RLS is enabled in part 2; policies are added once the app is pointed at
--    this database.
--  * Uses IF NOT EXISTS so the file can be re-run safely.

-- ---------------------------------------------------------------- companies
CREATE TABLE IF NOT EXISTS companies (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  domain      text,
  industry    text,
  size        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------- contacts
CREATE TABLE IF NOT EXISTS contacts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid REFERENCES companies(id) ON DELETE SET NULL,
  name        text NOT NULL,
  email       text NOT NULL,
  phone       text,
  role_title  text,
  tags        text,
  notes       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- -------------------------------------------------------------------- leads
-- A website form submission becomes a lead/client row here.
CREATE TABLE IF NOT EXISTS leads (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  email         text NOT NULL,
  phone         text NOT NULL,
  company       text,
  message       text,
  region        text NOT NULL DEFAULT 'Other',
  source        text NOT NULL DEFAULT 'Website Form',
  status        text NOT NULL DEFAULT 'New',
  priority      text DEFAULT 'Medium',
  estimated_value integer DEFAULT 15000,
  probability   integer DEFAULT 50,
  expected_close_date text,
  assigned_to   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  company_id    uuid REFERENCES companies(id) ON DELETE SET NULL,
  contact_id    uuid REFERENCES contacts(id) ON DELETE SET NULL,
  -- Public-intake custom field answers, keyed by the admin-defined field id.
  custom_values jsonb,
  deleted_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_assigned ON leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_status   ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_region   ON leads(region);
CREATE INDEX IF NOT EXISTS idx_leads_created  ON leads(created_at DESC);

-- Website-type co-owners: a lead can have several employees responsible.
CREATE TABLE IF NOT EXISTS lead_co_assignments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id    uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lead_id, user_id)
);

-- ------------------------------------------------------------------- tasks
CREATE TABLE IF NOT EXISTS tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id      uuid REFERENCES leads(id) ON DELETE CASCADE,
  contact_id   uuid REFERENCES contacts(id) ON DELETE SET NULL,
  title        text NOT NULL,
  due_date     date NOT NULL,
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed')),
  priority     text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  assigned_to  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_tasks_lead     ON tasks(lead_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);

-- ----------------------------------------------------------- activity_log
CREATE TABLE IF NOT EXISTS activity_log (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id    uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  author_id  uuid NOT NULL REFERENCES auth.users(id),
  note       text NOT NULL,
  type       text NOT NULL DEFAULT 'note',
  sentiment  text NOT NULL DEFAULT 'neutral',
  summary    text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_lead ON activity_log(lead_id);

-- ----------------------------------------------------------- notifications
-- Serves both the CRM bell and meeting reminders (the type column
-- discriminates them).
CREATE TABLE IF NOT EXISTS notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id    uuid REFERENCES leads(id) ON DELETE CASCADE,
  meeting_id uuid,
  type       text NOT NULL DEFAULT 'lead',
  message    text NOT NULL,
  is_read    integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notif_user    ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notif_meeting ON notifications(meeting_id);

-- ============================================================== SCHEDULING ==
-- Part 2: meetings, participants, reminders.
-- Meeting date/time are stored as local wall-clock values (date + time) so the
-- calendar renders exactly what was entered, with no timezone drift. remind_at
-- is a real timestamptz so the scheduler can compare it against now().

CREATE TABLE IF NOT EXISTS meetings (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id                 uuid REFERENCES leads(id) ON DELETE CASCADE,
  title                   text NOT NULL,
  purpose                 text,
  notes                   text,
  location                text,
  meeting_date            date NOT NULL,
  start_time              time NOT NULL,
  end_time                time,
  status                  text NOT NULL DEFAULT 'scheduled'
                            CHECK (status IN ('scheduled','completed','cancelled')),
  cancellation_reason     text,
  reminder_offset_minutes integer NOT NULL DEFAULT 60,
  created_by              uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cancelled_by            uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meetings_date   ON meetings(meeting_date);
CREATE INDEX IF NOT EXISTS idx_meetings_lead   ON meetings(lead_id);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON meetings(status);

-- M:N link between meetings and the employees attending them. A meeting with no
-- row here must never appear on an employee's calendar.
CREATE TABLE IF NOT EXISTS meeting_participants (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (meeting_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_participants_meeting ON meeting_participants(meeting_id);
CREATE INDEX IF NOT EXISTS idx_participants_user    ON meeting_participants(user_id);

-- One reminder per (meeting, employee). remind_at = start time - offset.
CREATE TABLE IF NOT EXISTS meeting_reminders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id      uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  remind_at       timestamptz NOT NULL,
  offset_minutes  integer NOT NULL DEFAULT 60,
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','sent','cancelled')),
  notification_id uuid,
  sent_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (meeting_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reminders_due ON meeting_reminders(status, remind_at);

-- notifications.meeting_id needs the meetings FK (added after meetings exists).
ALTER TABLE notifications
  DROP CONSTRAINT IF EXISTS notifications_meeting_id_fkey;
ALTER TABLE notifications
  ADD CONSTRAINT notifications_meeting_id_fkey
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE;

-- Keep meetings.updated_at fresh on every write.
CREATE OR REPLACE FUNCTION touch_meeting_updated_at() RETURNS trigger AS $fn$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$fn$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_meeting_updated_at ON meetings;
CREATE TRIGGER trg_meeting_updated_at
  BEFORE UPDATE ON meetings
  FOR EACH ROW EXECUTE FUNCTION touch_meeting_updated_at();

