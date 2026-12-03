import { Database } from "node:sqlite";

const db = new Database("prisma/db/custom.db", "readwrite");

try {
  const before = db.prepare("SELECT id, siteName FROM SiteSettings WHERE id = 'singleton'").get();
  console.log("BEFORE:", JSON.stringify(before));

  const info = db.prepare("UPDATE SiteSettings SET siteName = 'Bins' WHERE id = 'singleton'").run();
  console.log("UPDATE result:", JSON.stringify(info));

  const after = db.prepare("SELECT id, siteName FROM SiteSettings WHERE id = 'singleton'").get();
  console.log("AFTER:", JSON.stringify(after));
} finally {
  db.close();
}
