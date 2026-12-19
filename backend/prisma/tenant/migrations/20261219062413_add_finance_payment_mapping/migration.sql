-- CreateTable
CREATE TABLE "FinancePaymentMapping" (
    "key" TEXT NOT NULL DEFAULT 'DEFAULT',
    "cashAccountId" TEXT NOT NULL,
    "bankTransferAccountId" TEXT NOT NULL,
    "upiAccountId" TEXT NOT NULL,
    "chequeAccountId" TEXT NOT NULL,
    "cardAccountId" TEXT NOT NULL,
    "otherAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancePaymentMapping_pkey" PRIMARY KEY ("key")
);

-- AddForeignKey
ALTER TABLE "FinancePaymentMapping" ADD CONSTRAINT "FinancePaymentMapping_cashAccountId_fkey" FOREIGN KEY ("cashAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePaymentMapping" ADD CONSTRAINT "FinancePaymentMapping_bankTransferAccountId_fkey" FOREIGN KEY ("bankTransferAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePaymentMapping" ADD CONSTRAINT "FinancePaymentMapping_upiAccountId_fkey" FOREIGN KEY ("upiAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePaymentMapping" ADD CONSTRAINT "FinancePaymentMapping_chequeAccountId_fkey" FOREIGN KEY ("chequeAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePaymentMapping" ADD CONSTRAINT "FinancePaymentMapping_cardAccountId_fkey" FOREIGN KEY ("cardAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePaymentMapping" ADD CONSTRAINT "FinancePaymentMapping_otherAccountId_fkey" FOREIGN KEY ("otherAccountId") REFERENCES "FinanceAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
