import crypto from "crypto";

/**
 * Admin password hashing.
 *
 * New format: `scrypt$<salt hex>$<derived hex>` (salted, memory-hard).
 * Legacy format: 64 hex chars = plain SHA-256 (no salt) — still accepted on
 * verify so older DB backups keep working, but never produced anymore.
 *
 * The database file is committed to the repository, so an unsalted SHA-256 of a
 * guessable password is effectively plaintext. scrypt + per-row salt fixes that.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false;

  if (stored.startsWith("scrypt$")) {
    const [, saltHex, hashHex] = stored.split("$");
    if (!saltHex || !hashHex) return false;
    try {
      const salt = Buffer.from(saltHex, "hex");
      const expected = Buffer.from(hashHex, "hex");
      if (expected.length === 0) return false;
      const actual = crypto.scryptSync(password, salt, expected.length);
      return crypto.timingSafeEqual(actual, expected);
    } catch {
      return false;
    }
  }

  // Legacy unsalted SHA-256, 64 hex chars.
  if (/^[a-f0-9]{64}$/i.test(stored)) {
    const actual = Buffer.from(
      crypto.createHash("sha256").update(password).digest("hex"),
      "utf8",
    );
    const expected = Buffer.from(stored.toLowerCase(), "utf8");
    return crypto.timingSafeEqual(actual, expected);
  }

  return false;
}
