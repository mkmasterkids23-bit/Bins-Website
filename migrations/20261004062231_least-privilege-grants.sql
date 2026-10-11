-- ============================================================================
-- Least-privilege follow-up for the users/clients change set.
-- ============================================================================
-- RLS already gates these roles (policies decide *which rows*); these grants
-- tighten *what commands* each role may attempt at all:
--   anon          -> nothing, except INSERT into clients (public intake form)
--   authenticated -> full CRUD on tables (policies then narrow it down);
--                    read-only on the client_assignments view
-- ============================================================================
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT INSERT ON public.clients TO anon;            -- public intake form

REVOKE INSERT, UPDATE, DELETE ON public.client_assignments FROM authenticated;
GRANT SELECT ON public.client_assignments TO authenticated;

