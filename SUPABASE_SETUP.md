# Supabase database setup

The application uses Prisma with Supabase PostgreSQL. Do not commit connection
strings or put database passwords in source files.

1. For local Prisma commands, set `DATABASE_URL` in `.env` to Supabase's
   Session Pooler connection string (port 5432).
2. For Vercel, use Supabase's Transaction Pooler connection string (port 6543)
   as the Production `DATABASE_URL`. If it has no query string, append
   `?pgbouncer=true&connection_limit=5`; if it already has a query string,
   append `&pgbouncer=true&connection_limit=5`. URL-encode reserved characters
   in the password.
3. Generate the Prisma client and create/update the Supabase tables:

   ```sh
   npm run db:generate
   npm run db:push
   ```

The existing local SQLite content is not imported. Do not run any SQLite
import script unless you later decide to migrate that content.
