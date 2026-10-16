// One-time helper: builds prisma/schema.sqlite.prisma from prisma/schema.prisma
// so we can read the old SQLite database with a second Prisma client while the
// main client points at InsForge Postgres.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
let schema = fs.readFileSync(path.join(root, "prisma", "schema.prisma"), "utf8");

schema = schema.replace(
  'generator client {\n  provider = "prisma-client-js"\n}',
  'generator client {\n  provider   = "prisma-client-js"\n  output     = "../prisma/sqlite-client"\n}'
);
schema = schema.replace('provider = "postgresql"', 'provider = "sqlite"');
schema = schema.replace('url      = env("DATABASE_URL")', 'url      = "file:./db/custom.db"');

fs.writeFileSync(path.join(root, "prisma", "schema.sqlite.prisma"), schema);
console.log("Wrote prisma/schema.sqlite.prisma");
