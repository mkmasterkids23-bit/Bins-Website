#!/usr/bin/env node
// Set/rotate the admin password in the LOCAL SQLite database (prisma/db/custom.db).
//
//   node scripts/set-admin-password.mjs "MyNewStrongPassword"
//
// Stores an scrypt hash (see src/lib/password.ts). No credential is ever
// written to source control by this script.
import { PrismaClient } from "../prisma/sqlite-client/index.js";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";
import crypto from "crypto";

const db = new PrismaClient();

function randomPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(20);
  let out = "";
  for (let i = 0; i < 20; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

const supplied = process.argv[2] || process.env.ADMIN_PASSWORD;
if (!supplied) {
  console.error("Usage: node scripts/set-admin-password.mjs \"<new password>\"");
  process.exit(1);
}
if (supplied.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const admin = await db.admin.findFirst();
if (!admin) {
  console.error("No admin row found in prisma/db/custom.db — run a seed first.");
  process.exit(1);
}

await db.admin.update({
  where: { id: admin.id },
  data: { password: hashPassword(supplied), updatedAt: new Date() },
});

const check = await db.admin.findFirst();
const okNew = verifyPassword(supplied, check.password);
console.log("Stored hash format :", check.password.slice(0, 7) + "…");
console.log("New password works :", okNew);
await db.$disconnect();

// Only assert that "admin123" is rejected when it isn't the password being set.
if (!okNew || (supplied !== "admin123" && verifyPassword("admin123", check.password))) {
  console.error("VERIFICATION FAILED");
  process.exit(1);
}
console.log("Password set successfully.");
