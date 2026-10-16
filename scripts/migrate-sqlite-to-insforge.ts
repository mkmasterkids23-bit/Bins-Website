// One-time migration: copy every row from the old SQLite database
// (prisma/db/custom.db) into the InsForge Postgres database, preserving IDs,
// FK relations, timestamps, and soft-delete flags.
import { PrismaClient as SqliteClient } from "../prisma/sqlite-client";
import { PrismaClient as PgClient } from "@prisma/client";

const sqlite: Record<string, any> = new SqliteClient() as any;
const pg: Record<string, any> = new PgClient() as any;

const sqliteClient = sqlite as unknown as { $disconnect(): Promise<void> };
const pgClient = pg as unknown as { $disconnect(): Promise<void> };

// Delete order: children before parents so FK constraints hold.
const DELETE_ORDER = [
  "subMenuItem",
  "download",
  "menuItem",
  "agent",
  "agentCategory",
  "pricingPlan",
  "project",
  "footerLink",
  "office",
  "trustedBy",
  "processStep",
  "service",
  "stat",
  "siteSettings",
  "admin",
];

// Copy order: parents before children.
const COPY_ORDER = [...DELETE_ORDER].reverse();

async function main() {
  const summary: Record<string, number> = {};

  for (const name of DELETE_ORDER) {
    const res = await pg[name].deleteMany();
    if (res.count > 0) console.log(`cleared ${name}: ${res.count}`);
  }

  for (const name of COPY_ORDER) {
    const rows = await sqlite[name].findMany();
    if (rows.length > 0) {
      await pg[name].createMany({ data: rows });
    }
    summary[name] = rows.length;
  }

  console.log("Migrated rows from SQLite -> InsForge:");
  console.log(JSON.stringify(summary, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await sqliteClient.$disconnect();
    await pgClient.$disconnect();
  });
