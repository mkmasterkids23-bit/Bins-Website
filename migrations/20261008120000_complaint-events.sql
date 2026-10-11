-- Full complaint lifecycle audit trail (mirrors SQLite complaint_events).
-- Conversations live in complaint_messages; this table records WHEN a
-- complaint was opened, reassigned, closed or reopened so the admin can
-- replay the complete history instead of only the latest state.
CREATE TABLE IF NOT EXISTS public.complaint_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('opened', 'reassigned', 'closed', 'reopened')),
  actor_type text NOT NULL DEFAULT 'system' CHECK (actor_type IN ('staff', 'client', 'system')),
  actor_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  from_status text,
  to_status text,
  from_assignee uuid,
  to_assignee uuid,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_complaint_events_complaint
  ON public.complaint_events (complaint_id, created_at);

-- Reassignment reaches complaints through sync_complaint_assignee() (above)
-- and through the CRM's reassignment endpoint, so logging it here covers
-- every path with a single source of truth.
CREATE OR REPLACE FUNCTION public.log_complaint_reassign() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    INSERT INTO public.complaint_events (complaint_id, event_type, actor_type, from_assignee, to_assignee, note)
    VALUES (NEW.id, 'reassigned', 'system', OLD.assigned_to, NEW.assigned_to, 'Complaint handler changed.');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaint_events_reassign ON public.complaints;
CREATE TRIGGER trg_complaint_events_reassign
  AFTER UPDATE OF assigned_to ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.log_complaint_reassign();

-- Backfill lifecycle events for complaints that predate this table.
-- Guarded with NOT EXISTS so the migration stays idempotent.
INSERT INTO public.complaint_events (complaint_id, event_type, actor_type, to_status, note, created_at)
SELECT c.id, 'opened', 'system', 'Active', 'Complaint opened.', c.created_at
FROM public.complaints c
WHERE NOT EXISTS (
  SELECT 1 FROM public.complaint_events e
  WHERE e.complaint_id = c.id AND e.event_type = 'opened'
);

INSERT INTO public.complaint_events (complaint_id, event_type, actor_type, from_status, to_status, note, created_at)
SELECT c.id, 'closed', 'system', 'Active', 'Resolved', 'Complaint marked as resolved.', c.resolved_at
FROM public.complaints c
WHERE c.status = 'Resolved' AND c.resolved_at IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.complaint_events e
    WHERE e.complaint_id = c.id AND e.event_type = 'closed'
  );

ALTER TABLE public.complaint_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.complaint_events FROM anon;
GRANT SELECT ON public.complaint_events TO authenticated;

DROP POLICY IF EXISTS complaint_events_staff_access ON public.complaint_events;
CREATE POLICY complaint_events_staff_access ON public.complaint_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_events.complaint_id
    )
  );

NOTIFY pgrst, 'reload schema';
