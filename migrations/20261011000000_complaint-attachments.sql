-- Complaint message attachments (screenshots, PDFs, log bundles).
-- Each attachment rides inline on its message as a JSON entry
-- { name, type, size, data } where `data` is a base64 data URL, so no
-- external file host is needed. The server enforces the type allowlist
-- and the 4-files / 5-MB-every caps on every write (server/complaints.ts).
ALTER TABLE public.complaint_messages
  ADD COLUMN IF NOT EXISTS attachments jsonb;
