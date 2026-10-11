-- Final Leads: admin-picked leads to actively work on.
-- SQLite `leads.is_final` mirrors this; Supabase sync maps boolean <-> 0/1.
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS is_final boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_clients_final ON public.clients(is_final)
  WHERE deleted_at IS NULL;

NOTIFY pgrst, 'reload schema';
