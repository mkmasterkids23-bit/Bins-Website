// Uses the SQLite client (prisma/schema.sqlite.prisma -> prisma/sqlite-client),
// which holds the live site data in prisma/db/custom.db.
// The InsForge Postgres in .env is no longer reachable, so @prisma/client 500s
// every page. next.config.ts already bundles ./prisma/db/custom.db for deploy.
import { PrismaClient } from '../../prisma/sqlite-client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['error', 'warn'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db