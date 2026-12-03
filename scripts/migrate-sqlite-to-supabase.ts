// Copy rows from the old SQLite database into Supabase, preserving IDs,
// relations, timestamps, and soft-delete flags. Upserts make reruns safe.
import { PrismaClient as SqliteClient } from "../prisma/sqlite-client";
import { PrismaClient as PgClient } from "@prisma/client";

const sqlite: Record<string, any> = new SqliteClient() as any;
const pg: Record<string, any> = new PgClient() as any;

const sqliteClient = sqlite as unknown as { $disconnect(): Promise<void> };
const pgClient = pg as unknown as { $disconnect(): Promise<void> };

// Copy order: parents before children.
const COPY_ORDER = [
  "admin",
  "siteSettings",
  "stat",
  "service",
  "processStep",
  "trustedBy",
  "office",
  "footerLink",
  "project",
  "pricingPlan",
  "agentCategory",
  "agent",
  "menuItem",
  "download",
  "subMenuItem",
];

async function main() {
  const summary: Record<string, number> = {};

  for (const name of COPY_ORDER) {
    const rows = await sqlite[name].findMany();
    for (const row of rows) {
      await pg[name].upsert({
        where: { id: row.id },
        create: row,
        update: row,
      });
    }
    summary[name] = rows.length;
  }

  console.log("Imported rows from SQLite -> Supabase:");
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
