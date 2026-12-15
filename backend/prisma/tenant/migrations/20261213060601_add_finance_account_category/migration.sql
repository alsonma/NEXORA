-- CreateEnum
CREATE TYPE "FinanceAccountCategory" AS ENUM ('CASH', 'BANK', 'RECEIVABLE', 'OTHER');

-- AlterTable
ALTER TABLE "FinanceAccount" ADD COLUMN     "accountCategory" "FinanceAccountCategory" NOT NULL DEFAULT 'OTHER';
