-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'customer';

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'customer';
