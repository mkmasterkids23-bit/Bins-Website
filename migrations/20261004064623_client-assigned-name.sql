-- ============================================================================
-- Migration: assigned_name on clients (readable assignee in the raw table)
-- ============================================================================
-- clients.assigned_to already references users(id); this adds a denormalized
-- assigned_name column ON the clients table itself, so browsing the raw
-- clients table shows the employee instead of only a uuid.
--
-- The column is derived state and is NEVER edited by hand:
--   * trg_clients_assigned_name_sync — BEFORE INSERT / UPDATE OF assigned_to
--     recomputes the name from users (NULL assignee => NULL name).
--   * trg_users_assignee_rename     — AFTER UPDATE OF name on users pushes a
--     rename to every client that person owns.
--   * Deleting a user (FK ON DELETE SET NULL) fires the sync trigger and
--     clears the name.
-- SECURITY DEFINER so the anon intake INSERT (which has no read grant on
-- users) can still resolve the assignee. The client_assignments view remains
-- the full joined listing (name + email + role).
-- Every statement is guarded so the file can be re-run safely.
-- ============================================================================

-- ------------------------------------------------------------- A. the column
ALTER TABLE clients ADD COLUMN IF NOT EXISTS assigned_name text;

-- ------------------------------------------------------------ B. backfill
UPDATE clients c
SET assigned_name = u.name
FROM users u
WHERE c.assigned_to = u.id
  AND c.assigned_name IS DISTINCT FROM u.name;

UPDATE clients
SET assigned_name = NULL
WHERE assigned_to IS NULL
  AND assigned_name IS NOT NULL;

-- ------------------------------------------------------------ C. sync logic
CREATE OR REPLACE FUNCTION sync_client_assigned_name() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE
  v_name text;
BEGIN
  IF NEW.assigned_to IS NULL THEN
    NEW.assigned_name := NULL;
  ELSE
    SELECT name INTO v_name FROM users WHERE id = NEW.assigned_to;
    NEW.assigned_name := v_name;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_clients_assigned_name_sync ON clients;
CREATE TRIGGER trg_clients_assigned_name_sync
  BEFORE INSERT OR UPDATE OF assigned_to ON clients
  FOR EACH ROW EXECUTE FUNCTION sync_client_assigned_name();

-- Renaming a staff member updates every client assigned to them. This UPDATE
-- only touches assigned_name, so it does not re-fire the clients trigger.
CREATE OR REPLACE FUNCTION propagate_assignee_rename() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
BEGIN
  IF OLD.name IS DISTINCT FROM NEW.name THEN
    UPDATE clients SET assigned_name = NEW.name WHERE assigned_to = NEW.id;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_users_assignee_rename ON users;
CREATE TRIGGER trg_users_assignee_rename
  AFTER UPDATE OF name ON users
  FOR EACH ROW EXECUTE FUNCTION propagate_assignee_rename();

