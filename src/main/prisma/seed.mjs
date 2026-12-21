import crypto from "crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const defaultPassword = "admin123";
  const password = process.env.ADMIN_PASSWORD || defaultPassword;
  if (process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD) {
    throw new Error("Refusing to seed the default admin password in production. Set ADMIN_PASSWORD.");
  }
  if (!process.env.ADMIN_PASSWORD) {
    console.warn(`WARNING: seeding admin with the default password "${defaultPassword}". Change it immediately after login.`);
  }
  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password: passwordHash,
      email: "admin@workflow.local",
      role: "admin",
      can_announce: true,
      secret_key: crypto.randomBytes(16).toString("hex"),
    },
  });

  console.log(`Seeded default admin: ${admin.username} (id: ${admin.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
