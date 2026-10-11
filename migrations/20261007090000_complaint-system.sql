-- Complaint conversations reuse the CRM's clients and staff identities.
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES public.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Resolved')),
  client_access_token_hash text UNIQUE,
  resolved_at timestamptz,
  reopened_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_complaints_assignee_status
  ON public.complaints (assigned_to, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.complaint_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('staff', 'client')),
  sender_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (length(trim(body)) > 0 AND length(body) <= 10000),
  read_by_staff boolean NOT NULL DEFAULT false,
  read_by_client boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_complaint_messages_created
  ON public.complaint_messages (complaint_id, created_at);

CREATE OR REPLACE FUNCTION public.sync_complaint_assignee() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    UPDATE public.complaints
    SET assigned_to = NEW.assigned_to, updated_at = now()
    WHERE lead_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_complaint_assignee ON public.clients;
CREATE TRIGGER trg_sync_complaint_assignee
  AFTER UPDATE OF assigned_to ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.sync_complaint_assignee();

ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.complaints, public.complaint_messages FROM anon;
GRANT SELECT ON public.complaints, public.complaint_messages TO authenticated;

DROP POLICY IF EXISTS complaints_staff_access ON public.complaints;
CREATE POLICY complaints_staff_access ON public.complaints
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.clients c
      JOIN public.users u ON u.auth_user_id = auth.uid()
      WHERE c.id = complaints.lead_id
        AND (
          c.assigned_to = u.id
          OR EXISTS (
            SELECT 1 FROM public.lead_co_assignments ca
            WHERE ca.lead_id = c.id AND ca.user_id = u.auth_user_id
          )
        )
    )
  );

DROP POLICY IF EXISTS complaint_messages_staff_access ON public.complaint_messages;
CREATE POLICY complaint_messages_staff_access ON public.complaint_messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_messages.complaint_id
    )
  );

NOTIFY pgrst, 'reload schema';
