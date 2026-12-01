import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

async function main() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error("Set ADMIN_PASSWORD to a password of at least 12 characters.");
  }

  const prisma = new PrismaClient();
  try {
    const admin = await prisma.admin.findUnique({
      where: { email: "admin@binshub.com" },
      select: { id: true, email: true },
    });

    if (!admin) {
      throw new Error("Admin account admin@binshub.com was not found.");
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: { password: hashPassword(password), updatedAt: new Date() },
    });

    console.log(`Updated password for ${admin.email}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Could not update the admin password:", error);
  process.exitCode = 1;
});
