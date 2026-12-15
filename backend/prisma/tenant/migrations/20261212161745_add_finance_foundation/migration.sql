-- CreateEnum
CREATE TYPE "FinanceAccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "FinanceAccountStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "FinanceFiscalYearStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "FinanceJournalStatus" AS ENUM ('DRAFT', 'POSTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "FinancePaymentDirection" AS ENUM ('RECEIPT', 'PAYMENT');

-- CreateEnum
CREATE TYPE "FinancePaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'UPI', 'OTHER');

-- CreateEnum
CREATE TYPE "FinancePaymentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "FinanceTaxType" AS ENUM ('GST', 'VAT', 'SALES_TAX', 'SERVICE_TAX', 'OTHER');

-- CreateTable
CREATE TABLE "FinanceSettings" (
    "key" TEXT NOT NULL DEFAULT 'DEFAULT',
    "countryCode" VARCHAR(2) NOT NULL DEFAULT 'IN',
    "countryName" VARCHAR(100) NOT NULL DEFAULT 'India',
    "baseCurrency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "currencySymbol" VARCHAR(10) NOT NULL DEFAULT '₹',
    "fiscalYearStartMonth" INTEGER NOT NULL DEFAULT 4,
    "fiscalYearStartDay" INTEGER NOT NULL DEFAULT 1,
    "taxRegistrationNumber" VARCHAR(100),
    "taxRegistrationType" VARCHAR(50),
    "taxEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceSettings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "FinanceAccount" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(500),
    "accountType" "FinanceAccountType" NOT NULL,
    "status" "FinanceAccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "isSystemAccount" BOOLEAN NOT NULL DEFAULT false,
    "parentAccountId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceFiscalYear" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "FinanceFiscalYearStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceFiscalYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceJournalEntry" (
    "id" TEXT NOT NULL,
    "entryNumber" VARCHAR(50) NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "description" VARCHAR(1000),
    "reference" VARCHAR(150),
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "exchangeRate" DECIMAL(18,8) NOT NULL DEFAULT 1,
    "baseCurrency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "status" "FinanceJournalStatus" NOT NULL DEFAULT 'DRAFT',
    "fiscalYearId" TEXT NOT NULL,
    "createdByUserId" VARCHAR(191),
    "postedByUserId" VARCHAR(191),
    "postedAt" TIMESTAMP(3),
    "reversedFromId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceJournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceJournalLine" (
    "id" TEXT NOT NULL,
    "journalEntryId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "description" VARCHAR(500),
    "debit" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "credit" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinanceJournalLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceTaxCode" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(500),
    "taxType" "FinanceTaxType" NOT NULL,
    "rate" DECIMAL(8,4) NOT NULL,
    "countryCode" VARCHAR(2) NOT NULL,
    "regionCode" VARCHAR(20),
    "isCompound" BOOLEAN NOT NULL DEFAULT false,
    "isInclusive" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceTaxCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancePayment" (
    "id" TEXT NOT NULL,
    "paymentNumber" VARCHAR(50) NOT NULL,
    "direction" "FinancePaymentDirection" NOT NULL,
    "method" "FinancePaymentMethod" NOT NULL,
    "status" "FinancePaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "exchangeRate" DECIMAL(18,8) NOT NULL DEFAULT 1,
    "counterpartyName" VARCHAR(200),
    "reference" VARCHAR(150),
    "notes" VARCHAR(1000),
    "journalEntryId" TEXT,
    "createdByUserId" VARCHAR(191),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancePayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FinanceAccount_code_key" ON "FinanceAccount"("code");

-- CreateIndex
CREATE INDEX "FinanceAccount_accountType_status_idx" ON "FinanceAccount"("accountType", "status");

-- CreateIndex
CREATE INDEX "FinanceAccount_parentAccountId_idx" ON "FinanceAccount"("parentAccountId");

-- CreateIndex
CREATE INDEX "FinanceFiscalYear_status_idx" ON "FinanceFiscalYear"("status");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceFiscalYear_startDate_endDate_key" ON "FinanceFiscalYear"("startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceJournalEntry_entryNumber_key" ON "FinanceJournalEntry"("entryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceJournalEntry_reversedFromId_key" ON "FinanceJournalEntry"("reversedFromId");

-- CreateIndex
CREATE INDEX "FinanceJournalEntry_entryDate_status_idx" ON "FinanceJournalEntry"("entryDate", "status");

-- CreateIndex
CREATE INDEX "FinanceJournalEntry_fiscalYearId_entryDate_idx" ON "FinanceJournalEntry"("fiscalYearId", "entryDate");

-- CreateIndex
CREATE INDEX "FinanceJournalLine_journalEntryId_idx" ON "FinanceJournalLine"("journalEntryId");

-- CreateIndex
CREATE INDEX "FinanceJournalLine_accountId_idx" ON "FinanceJournalLine"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceTaxCode_code_key" ON "FinanceTaxCode"("code");

-- CreateIndex
CREATE INDEX "FinanceTaxCode_countryCode_isActive_idx" ON "FinanceTaxCode"("countryCode", "isActive");

-- CreateIndex
CREATE INDEX "FinanceTaxCode_taxType_idx" ON "FinanceTaxCode"("taxType");

-- CreateIndex
CREATE UNIQUE INDEX "FinancePayment_paymentNumber_key" ON "FinancePayment"("paymentNumber");

-- CreateIndex
CREATE UNIQUE INDEX "FinancePayment_journalEntryId_key" ON "FinancePayment"("journalEntryId");

-- CreateIndex
CREATE INDEX "FinancePayment_paymentDate_status_idx" ON "FinancePayment"("paymentDate", "status");

-- CreateIndex
CREATE INDEX "FinancePayment_direction_status_idx" ON "FinancePayment"("direction", "status");

-- AddForeignKey
ALTER TABLE "FinanceAccount" ADD CONSTRAINT "FinanceAccount_parentAccountId_fkey" FOREIGN KEY ("parentAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceJournalEntry" ADD CONSTRAINT "FinanceJournalEntry_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FinanceFiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceJournalEntry" ADD CONSTRAINT "FinanceJournalEntry_reversedFromId_fkey" FOREIGN KEY ("reversedFromId") REFERENCES "FinanceJournalEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceJournalLine" ADD CONSTRAINT "FinanceJournalLine_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "FinanceJournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceJournalLine" ADD CONSTRAINT "FinanceJournalLine_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePayment" ADD CONSTRAINT "FinancePayment_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "FinanceJournalEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
