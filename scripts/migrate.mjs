#!/usr/bin/env node
/**
 * Applies migrations/*.sql to the Supabase Postgres database, in filename
 * order, tracking what has run in a `schema_migrations` table. Re-running is
 * safe: already-applied files are skipped.
 *
 * Usage:
 *   npm run db:migrate           # apply everything pending
 *   node scripts/migrate.mjs --dry-run
 *
 * Connection: SUPABASE_DATABASE_URL (or DATABASE_URL / PG_URL) from .env.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: path.join(process.cwd(), '.env') });

const { Client } = pg;
const url =
  process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL || process.env.PG_URL;

if (!url) {
  console.error(
    'Missing connection string. Set SUPABASE_DATABASE_URL in .env, e.g.\n' +
      '  SUPABASE_DATABASE_URL="postgresql://user:pass@host:6543/postgres?sslmode=require"'
  );
  process.exit(2);
}

// pg parses `sslmode` from the URL, which would override the explicit
// `ssl: { rejectUnauthorized: false }` below (needed for the Supabase
// pooler's certificate chain) — so strip it; TLS stays on via `ssl`.
const [urlBase, urlQuery = ''] = url.split('?');
const keptParams = urlQuery.split('&').filter((p) => p && !p.startsWith('sslmode='));
const dbUrl = keptParams.length ? `${urlBase}?${keptParams.join('&')}` : urlBase;

const DRY_RUN = process.argv.includes('--dry-run');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

async function main() {
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  });
  await client.connect();
  console.log('Connected to Supabase Postgres.');

  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const applied = new Set(
    (await client.query('SELECT filename FROM schema_migrations')).rows.map((r) => r.filename)
  );

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  let ran = 0;
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`  = ${file} (already applied)`);
      continue;
    }
    // Strip a UTF-8 BOM if present — Postgres would reject it as a syntax error.
    let sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    if (sql.charCodeAt(0) === 0xfeff) sql = sql.slice(1);

    if (DRY_RUN) {
      console.log(`  ? ${file} (pending, dry run)`);
      continue;
    }

    console.log(`  > applying ${file} ...`);
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`    ok`);
      ran++;
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`    FAILED: ${err.message}`);
      await client.end();
      process.exit(1);
    }
  }

  if (ran === 0) console.log('Schema is up to date — nothing to apply.');
  else console.log(`Applied ${ran} migration(s).`);
  await client.end();
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
