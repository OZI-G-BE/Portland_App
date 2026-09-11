import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

async function main() {
  const email = "admin@portland.com";
  const password = "portland123";

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    console.log("Admin user already exists.");
    return;
  }

  const passwordHash = await hashPassword(password);

  const created = await prisma.user.create({
    data: {
      name: "Portland Administrator",
      email,
      passwordHash,
      emailVerifiedAt: new Date(),
      role: "admin",
    },
  });

  console.log("Admin user created:", created.email);
}

main()
  .catch((error) => {
    console.error("Failed to create admin user:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
