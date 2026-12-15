/*
  Warnings:

  - A unique constraint covering the columns `[financeJournalEntryId]` on the table `PayrollRun` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "PayrollRun" ADD COLUMN     "financeJournalEntryId" TEXT;

-- CreateTable
CREATE TABLE "PayrollAccountMapping" (
    "key" TEXT NOT NULL DEFAULT 'DEFAULT',
    "salaryExpenseAccountId" TEXT NOT NULL,
    "allowancesExpenseAccountId" TEXT NOT NULL,
    "salaryPayableAccountId" TEXT NOT NULL,
    "pfPayableAccountId" TEXT NOT NULL,
    "professionalTaxPayableAccountId" TEXT NOT NULL,
    "otherDeductionsPayableAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollAccountMapping_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "PayrollRun_financeJournalEntryId_key" ON "PayrollRun"("financeJournalEntryId");

-- AddForeignKey
ALTER TABLE "PayrollRun" ADD CONSTRAINT "PayrollRun_financeJournalEntryId_fkey" FOREIGN KEY ("financeJournalEntryId") REFERENCES "FinanceJournalEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollAccountMapping" ADD CONSTRAINT "PayrollAccountMapping_salaryExpenseAccountId_fkey" FOREIGN KEY ("salaryExpenseAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollAccountMapping" ADD CONSTRAINT "PayrollAccountMapping_allowancesExpenseAccountId_fkey" FOREIGN KEY ("allowancesExpenseAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollAccountMapping" ADD CONSTRAINT "PayrollAccountMapping_salaryPayableAccountId_fkey" FOREIGN KEY ("salaryPayableAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollAccountMapping" ADD CONSTRAINT "PayrollAccountMapping_pfPayableAccountId_fkey" FOREIGN KEY ("pfPayableAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollAccountMapping" ADD CONSTRAINT "PayrollAccountMapping_professionalTaxPayableAccountId_fkey" FOREIGN KEY ("professionalTaxPayableAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollAccountMapping" ADD CONSTRAINT "PayrollAccountMapping_otherDeductionsPayableAccountId_fkey" FOREIGN KEY ("otherDeductionsPayableAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
