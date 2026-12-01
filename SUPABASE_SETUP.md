# Supabase database setup

The application uses Prisma with Supabase PostgreSQL. Do not commit connection
strings or put database passwords in source files.

1. Set `DATABASE_URL` to Supabase's Session Pooler connection string in
   Vercel's project environment variables and in your local `.env`.
   URL-encode reserved characters in the database password.
2. Generate the Prisma client and create/update the Supabase tables:

   ```sh
   npm run db:generate
   npm run db:push
   ```

The existing local SQLite content is not imported. Do not run any SQLite
import script unless you later decide to migrate that content.
Set `DATABASE_URL` in Vercel before deploying the PostgreSQL-backed app.
