-- A complaint message may now be attachment-only (body ''), so the
-- historical non-empty-body CHECK must be relaxed. The NOT NULL column
-- definition still applies — only the CHECK goes.
ALTER TABLE public.complaint_messages
  DROP CONSTRAINT IF EXISTS complaint_messages_body_check;
