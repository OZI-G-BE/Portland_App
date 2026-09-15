import { PrismaClient } from '@/app/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  // DATABASE_URL is read at runtime so the same client works locally and on Vercel.
  connectionString: process.env.DATABASE_URL,
});

export const prisma = new PrismaClient({ adapter });
