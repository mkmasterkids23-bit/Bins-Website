-- ============================================================================
-- Migration: CRM operations schema (Supabase) — completes the structured model
-- ============================================================================
-- The first four migrations mirror the InsForge schema (core CRM + users and
-- clients + grants). This migration brings over EVERYTHING else the CRM app
-- stores so that Supabase holds the complete dataset in a structured way:
--
--   A. Missing columns on existing tables
--        users.password_hash          (login hashes survive the move)
--        clients.ai_score / risk_* / timeline_summary / handoff_packet
--        activity_log.action_items
--   B. New tables
--        assignment_rules, email_workflows, email_logs, proposals,
--        lead_suppressions, sheets_sync_config, sheets_sync_logs,
--        sheets_buffer, automation_rules, automation_logs,
--        client_form_fields, website_checklist, website_type_assignments,
--        lead_requirements
--   C. RLS + least-privilege grants for the new tables (same pattern as
--      20261004061624_users-and-clients.sql: staff full access, anon nothing).
--
-- Every statement is guarded (IF NOT EXISTS) so the file can be re-run safely.
-- ============================================================================

-- -------------------------------------------------- A. missing columns
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash text;

ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS ai_score integer DEFAULT 75;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS risk_level text DEFAULT 'Low';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS risk_reasons text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS timeline_summary text;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS handoff_packet text;

ALTER TABLE public.activity_log ADD COLUMN IF NOT EXISTS action_items text;

-- -------------------------------------------------- B. new tables

-- Admin-configured routing: which employee handles which field value
-- (e.g. region West -> employee X). Lower priority wins.
CREATE TABLE IF NOT EXISTS assignment_rules (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  field_name        text NOT NULL,
  field_value       text NOT NULL,
  assign_to_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  priority          integer NOT NULL DEFAULT 0,
  is_active         boolean NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS idx_assignment_rules_field
  ON assignment_rules (field_name, field_value);

-- Email marketing / lifecycle workflows triggered by CRM events.
CREATE TABLE IF NOT EXISTS email_workflows (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  trigger_event text NOT NULL,
  subject       text NOT NULL,
  body_template text NOT NULL,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- One row per email the CRM sent (or logged to the outbox).
CREATE TABLE IF NOT EXISTS email_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id         uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  workflow_id     uuid REFERENCES public.email_workflows(id) ON DELETE SET NULL,
  recipient_email text NOT NULL,
  recipient_name  text NOT NULL,
  subject         text NOT NULL,
  body            text NOT NULL,
  status          text NOT NULL DEFAULT 'delivered',
  sent_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_email_logs_lead ON email_logs (lead_id);

-- Commercial proposals / deals per client.
CREATE TABLE IF NOT EXISTS proposals (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id              uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  company_id           uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  title                text NOT NULL,
  status               text NOT NULL DEFAULT 'Draft',
  total_amount         numeric(12,2) NOT NULL DEFAULT 0,
  currency             text NOT NULL DEFAULT 'USD',
  valid_until          date,
  scope_of_work        text,
  line_items           text,
  terms                text,
  client_contact_name  text,
  client_contact_email text,
  company_signer_name  text,
  created_by           uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_proposals_lead    ON proposals (lead_id);
CREATE INDEX IF NOT EXISTS idx_proposals_company ON proposals (company_id);

-- Tombstones for leads deleted in the CRM so Google Sheets sync does not
-- resurrect them on the next pull.
CREATE TABLE IF NOT EXISTS lead_suppressions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_row_id text,
  lead_name    text NOT NULL,
  lead_id      uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  deleted_by   text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_suppress_name
  ON lead_suppressions (lower(trim(lead_name)));

-- Google Sheets integration: singleton config row, sync history, and the
-- pending row buffer (Agent Leads screen).
CREATE TABLE IF NOT EXISTS sheets_sync_config (
  id                    integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  sheet_url             text,
  sheet_name            text DEFAULT 'Leads',
  worksheet_name        text DEFAULT 'sheet 1',
  auto_sync             boolean NOT NULL DEFAULT true,
  show_agent_leads_menu boolean NOT NULL DEFAULT false,
  last_synced_at        timestamptz,
  total_synced          integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sheets_sync_logs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rows_found integer,
  new_leads  integer,
  status     text,
  message    text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sheets_buffer (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_row_id    text,
  date            text,
  name            text NOT NULL,
  contact_source  text,
  main_features   text,
  mark_lead       text,
  email           text,
  phone           text,
  company         text,
  role_title      text,
  industry        text,
  region          text DEFAULT 'Other',
  estimated_value integer DEFAULT 25000,
  message         text,
  synced          boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- Automation engine: configured rules + execution history.
CREATE TABLE IF NOT EXISTS automation_rules (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  trigger_event text NOT NULL,
  action_type   text NOT NULL,
  description   text NOT NULL,
  is_active     boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS automation_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name    text NOT NULL,
  lead_id      uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  lead_name    text,
  action_taken text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_automation_logs_lead ON automation_logs (lead_id);

-- Public intake form: admin-defined custom fields (label/type/options).
CREATE TABLE IF NOT EXISTS client_form_fields (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label       text NOT NULL,
  type        text NOT NULL DEFAULT 'text',
  required    boolean NOT NULL DEFAULT false,
  placeholder text,
  options     text,
  enabled     boolean NOT NULL DEFAULT true,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Website types a client can request. Integer ids are kept because
-- lead_requirements and website_type_assignments reference them as data.
CREATE TABLE IF NOT EXISTS website_checklist (
  id         integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  label      text NOT NULL,
  enabled    boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- M:N routing of website type -> responsible employee(s).
CREATE TABLE IF NOT EXISTS website_type_assignments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id integer NOT NULL REFERENCES public.website_checklist(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (checklist_id, user_id)
);

-- Snapshot of the website types a client picked on the intake form.
CREATE TABLE IF NOT EXISTS lead_requirements (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id      uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  checklist_id integer NOT NULL,
  label        text NOT NULL,
  UNIQUE (lead_id, checklist_id)
);
CREATE INDEX IF NOT EXISTS idx_lead_requirements_lead ON lead_requirements (lead_id);

-- -------------------------------------------------- C. RLS + grants
-- Same pattern as 20261004061624: RLS everywhere, staff full access,
-- anon nothing (its only grant is INSERT on clients, set by the earlier
-- least-privilege migration and unaffected here).
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'assignment_rules', 'email_workflows', 'email_logs', 'proposals',
      'lead_suppressions', 'sheets_sync_config', 'sheets_sync_logs',
      'sheets_buffer', 'automation_rules', 'automation_logs',
      'client_form_fields', 'website_checklist', 'website_type_assignments',
      'lead_requirements'
    ])
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS staff_all ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY staff_all ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t
    );
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
  END LOOP;
END;
$$;

-- Let PostgREST pick up the schema changes immediately.
NOTIFY pgrst, 'reload schema';
