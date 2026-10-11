# AGENTS.md

## Supabase backend (replaces InsForge)

This project stores its structured data in [Supabase](https://supabase.com) Postgres (transaction pooler on port 6543). The former InsForge backend has been fully replaced: migrations, seed, and the complete CRM dataset now live in Supabase.

- **Connection:** `SUPABASE_DATABASE_URL` in `.env` (see `.env.example`). Never hardcode or commit credentials.
- **Commands:**
  - `npm run db:migrate` — applies `migrations/*.sql` in filename order (tracked in `schema_migrations`).
  - `npm run db:import` — imports every table of the local `crm.sqlite` into Supabase (uuid crosswalks preserve all foreign keys). `--keep` skips the wipe.
  - `npm run db:seed` — optional sample-data seed (`--keep` to append). Replaces business data — prefer `db:import` for real data.
- **Schema (public):** `users` (staff directory, 1:1 to `auth.users` via `auth_user_id`, keeps `password_hash`), `clients` (formerly SQLite `leads`), `companies`, `contacts`, `tasks`, `activity_log`, `notifications`, `meetings` + `meeting_participants` + `meeting_reminders`, `lead_co_assignments`, `assignment_rules`, `email_workflows`/`email_logs`, `proposals`, `lead_suppressions`, Google Sheets sync (`sheets_sync_config`/`sheets_sync_logs`/`sheets_buffer`), `automation_rules`/`automation_logs`, intake form config (`client_form_fields`, `website_checklist`, `website_type_assignments`, `lead_requirements`), plus the `client_assignments` view.
- **Key patterns:**
  - Primary keys are `uuid` (except `website_checklist.id`, which stays `integer` because it is referenced as data); timestamps are `timestamptz`.
  - Client ownership: `clients.assigned_to -> users(id)` (staff directory, not raw auth uuids); other ownership columns reference `auth.users(id)`.
  - Identity lives in `auth.users` (GoTrue). Import/seed scripts bootstrap those rows; real sign-ups fill them via Supabase Auth.
  - RLS is enabled on every public table: staff (`authenticated`) full CRUD, `anon` only `INSERT` on `clients` (public intake form).
  - Database inserts in scripts are multi-row and parameterized; scripts run in one transaction and are re-runnable.
  - The Express app (`server.ts`) still serves from local `crm.sqlite` (sql.js); `npm run db:import` pushes that data to Supabase.

## InsForge skills (legacy)

The InsForge skills (`insforge`, `insforge-cli`, `insforge-debug`, `insforge-integrations`) may still be installed, but this project no longer targets InsForge — use them only if you explicitly need to interact with the legacy InsForge project (`https://tt6gtki8.ap-southeast.insforge.app`). For all new work, use Supabase (direct SQL via `scripts/migrate.mjs` / `scripts/import-sqlite-to-supabase.mjs`, or the Supabase dashboard/CLI).

