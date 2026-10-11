-- ============================================================================
-- Migration: users (staff directory) + clients table + assignments + RLS
-- ============================================================================
-- Part A: public.users — CRM staff directory (admins & employees), linked
--         1:1 (nullable) to InsForge auth.users via auth_user_id.
-- Part B: rename the client list `leads` -> `clients` (same rows, FKs follow)
--         and re-point clients.assigned_to to public.users(id) so assignments
--         resolve to a named person instead of a raw auth uuid.
-- Part C: client_assignments view — all clients with their assignee details.
-- Part D: row-level security on every public table (none had RLS before).
-- Every statement is guarded (IF NOT EXISTS / to_regclass) so the file can be
-- re-run safely.
-- ============================================================================

-- ----------------------------------------------------------- A. users table
CREATE TABLE IF NOT EXISTS users (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name         text NOT NULL,
  email        text NOT NULL,
  role         text NOT NULL DEFAULT 'employee'
               CHECK (role IN ('admin','employee','client')),
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_ci ON users (lower(email));
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

CREATE OR REPLACE FUNCTION touch_users_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $fn$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION touch_users_updated_at();

-- Staff seed: the four InsForge auth identities (kept so existing client
-- assignments resolve) plus the production CRM accounts from the live app.
--
-- Supabase note: auth.users is owned by GoTrue and normally filled by real
-- sign-ups. On a fresh database it is empty, so the four fixed identities are
-- bootstrapped here (FK targets only — no password) before the directory rows
-- below reference them. Guarded with ON CONFLICT so re-runs are no-ops.
INSERT INTO auth.users
  (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
   created_at, updated_at)
VALUES
  ('a0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'admin@binswebsite.example',
   '{"provider":"email","providers":["email"]}', '{"name":"Admin"}', now(), now()),
  ('a0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'sarah@binswebsite.example',
   '{"provider":"email","providers":["email"]}', '{"name":"Sarah"}', now(), now()),
  ('a0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'emp2@binswebsite.example',
   '{"provider":"email","providers":["email"]}', '{"name":"Employee 2"}', now(), now()),
  ('a0000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'emp3@binswebsite.example',
   '{"provider":"email","providers":["email"]}', '{"name":"Employee 3"}', now(), now())
ON CONFLICT (id) DO NOTHING;
DO $$
DECLARE rec record;
BEGIN
  FOR rec IN
    SELECT * FROM (VALUES
      ('a0000000-0000-4000-8000-000000000001'::uuid, 'Admin',      'admin@binswebsite.example', 'admin'),
      ('a0000000-0000-4000-8000-000000000002'::uuid, 'Sarah',      'sarah@binswebsite.example', 'employee'),
      ('a0000000-0000-4000-8000-000000000003'::uuid, 'Employee 2', 'emp2@binswebsite.example',  'employee'),
      ('a0000000-0000-4000-8000-000000000004'::uuid, 'Employee 3', 'emp3@binswebsite.example',  'employee'),
      (NULL::uuid,                                   'Admin',      'Admin@gmail.com',           'admin'),
      (NULL::uuid,                                   'CRM Staff',  'crm123@gmail.com',          'admin')
    ) AS v(auth_user_id, name, email, role)
  LOOP
    INSERT INTO users (auth_user_id, name, email, role)
    SELECT rec.auth_user_id, rec.name, rec.email, rec.role
    WHERE NOT EXISTS (
      SELECT 1 FROM users u WHERE lower(u.email) = lower(rec.email)
    );
  END LOOP;
END;
$$;

-- Admin check used by the RLS policies. SECURITY DEFINER + pinned search_path
-- so policies can consult `users` without recursing into its own policies.
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE auth_user_id = auth.uid()
      AND role = 'admin'
      AND is_active
  );
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ------------------------------------------- B. rename leads -> clients
-- The client list already exists as `leads`; renaming (instead of copying)
-- keeps one source of truth and every FK that references it follows along.
DO $$
BEGIN
  IF to_regclass('public.leads') IS NOT NULL
     AND to_regclass('public.clients') IS NULL THEN
    ALTER TABLE leads RENAME TO clients;
  END IF;
END;
$$;

-- Index names do not follow a table rename; align them with the new name.
DO $$
DECLARE idx record;
BEGIN
  FOR idx IN
    SELECT * FROM (VALUES
      ('idx_leads_assigned', 'idx_clients_assigned'),
      ('idx_leads_status',   'idx_clients_status'),
      ('idx_leads_region',   'idx_clients_region'),
      ('idx_leads_created',  'idx_clients_created'),
      ('leads_pkey',         'clients_pkey')
    ) AS v(old_name, new_name)
  LOOP
    IF to_regclass('public.' || idx.old_name) IS NOT NULL
       AND to_regclass('public.' || idx.new_name) IS NULL THEN
      EXECUTE format('ALTER INDEX %I RENAME TO %I', idx.old_name, idx.new_name);
    END IF;
  END LOOP;
END;
$$;

-- Ownership: clients.assigned_to now points at the staff directory.
-- 1) drop the legacy FK (its name did not follow the table rename)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'leads_assigned_to_fkey'
      AND conrelid = to_regclass('public.clients')
  ) THEN
    ALTER TABLE clients DROP CONSTRAINT leads_assigned_to_fkey;
  END IF;
END;
$$;

-- 2) remap existing auth uuids to their staff-directory rows (idempotent)
UPDATE clients c
SET assigned_to = u.id
FROM users u
WHERE u.auth_user_id = c.assigned_to
  AND c.assigned_to IS NOT NULL;

-- 3) enforce assignments through users(id) — only when no orphans remain
DO $$
BEGIN
  IF NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conname = 'clients_assigned_to_fkey'
     )
     AND to_regclass('public.clients') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM clients c
       WHERE c.assigned_to IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = c.assigned_to)
     ) THEN
    ALTER TABLE clients
      ADD CONSTRAINT clients_assigned_to_fkey
      FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END;
$$;

-- ------------------------------------------------------ C. readable view
-- Every client with the name/email/role of the staff member assigned to it.
CREATE OR REPLACE VIEW client_assignments AS
SELECT
  c.id, c.name, c.email, c.phone, c.company, c.status, c.priority,
  c.region, c.source, c.estimated_value, c.probability,
  c.created_at, c.updated_at, c.assigned_to,
  u.name  AS assigned_name,
  u.email AS assigned_email,
  u.role  AS assigned_role
FROM clients c
LEFT JOIN users u ON u.id = c.assigned_to;

-- ------------------------------------------------ D. row-level security
-- Nothing in public had RLS enabled; enable it everywhere first.
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END;
$$;

-- users: any signed-in staff member can read the directory; admins manage it.
DROP POLICY IF EXISTS users_staff_read ON users;
CREATE POLICY users_staff_read ON users
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS users_admin_write ON users;
CREATE POLICY users_admin_write ON users
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- clients: staff read and add; the assigned owner (or an admin) may edit;
-- only admins delete; anonymous visitors may only submit intake forms.
DROP POLICY IF EXISTS clients_staff_read ON clients;
CREATE POLICY clients_staff_read ON clients
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS clients_staff_insert ON clients;
CREATE POLICY clients_staff_insert ON clients
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS clients_owner_update ON clients;
CREATE POLICY clients_owner_update ON clients
  FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    OR assigned_to IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR assigned_to IN (SELECT id FROM public.users WHERE auth_user_id = auth.uid())
  );

DROP POLICY IF EXISTS clients_admin_delete ON clients;
CREATE POLICY clients_admin_delete ON clients
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS clients_public_intake ON clients;
CREATE POLICY clients_public_intake ON clients
  FOR INSERT TO anon WITH CHECK (true);

-- Operational tables (tasks, meetings, activity, notifications, ...): full
-- access for signed-in staff, no anonymous access at all.
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND c.relname NOT IN ('users', 'clients')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS staff_all ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY staff_all ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t
    );
  END LOOP;
END;
$$;

-- ------------------------------------------------------------- privileges
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
  LOOP
    EXECUTE format(
      'GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated',
      t
    );
  END LOOP;
END;
$$;

GRANT INSERT ON clients TO anon;                 -- public intake form
GRANT SELECT ON client_assignments TO authenticated;
REVOKE ALL ON client_assignments FROM PUBLIC, anon;

-- Let PostgREST pick up the schema changes immediately.
NOTIFY pgrst, 'reload schema';



