/*
  Warnings:

  - A unique constraint covering the columns `[payrollItemId]` on the table `FinancePayment` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "FinancePayment" ADD COLUMN     "payrollItemId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "FinancePayment_payrollItemId_key" ON "FinancePayment"("payrollItemId");

-- AddForeignKey
ALTER TABLE "FinancePayment" ADD CONSTRAINT "FinancePayment_payrollItemId_fkey" FOREIGN KEY ("payrollItemId") REFERENCES "PayrollItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
