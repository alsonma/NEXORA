
import { randomUUID } from "node:crypto";
import { Prisma } from "../../generated/tenant-prisma/client.js";

import type {
  PrismaClient
} from "../../generated/tenant-prisma/client.js";

import type {
  CreateFinancePaymentInput,
  FinancePaymentQuery
} from "./finance-payment.validation.ts";

export class FinancePaymentError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FinancePaymentError";
    this.statusCode = statusCode;
  }
}

type PaymentDB = Prisma.TransactionClient;

// Lock a fiscal year before creating an accounting entry.
const lockPaymentFiscalYear = async (
  tx: PaymentDB,
  fiscalYearId: string
): Promise<void> => {
  const lockedYears = await tx.$queryRaw<{ id: string }[]>`
    SELECT id
    FROM "FinanceFiscalYear"
    WHERE id = ${fiscalYearId}
    FOR UPDATE
  `;

  if (lockedYears.length === 0) {
    throw new FinancePaymentError(
      "Fiscal year not found",
      404
    );
  }
};

// Retry serializable transactions when Prisma reports a write conflict.
const withSerializableRetry = async <T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const isTransactionConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034";

      if (!isTransactionConflict) {
        throw error;
      }

      if (attempt === maxAttempts) {
        throw new FinancePaymentError(
          "The payment operation encountered repeated transaction conflicts. Please try again.",
          409
        );
      }

      await new Promise(resolve =>
        setTimeout(resolve, 100 * attempt)
      );
    }
  }

  throw new FinancePaymentError(
    "Unable to complete the payment operation",
    409
  );
};

// Convert an amount to a safe two-decimal monetary value.
const toMoney = (amount: number): string => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new FinancePaymentError("Invalid payment amount");
  }

  const cents = Math.round(amount * 100);

  if (!Number.isSafeInteger(cents)) {
    throw new FinancePaymentError(
      "Payment amount exceeds the supported precision"
    );
  }

  return (cents / 100).toFixed(2);
};

// Validate the selected cash or bank account.
const validatePaymentAccount = async (
  tx: PaymentDB,
  accountId: string
) => {
  const account = await tx.financeAccount.findUnique({
    where: { id: accountId }
  });

  if (!account) {
    throw new FinancePaymentError(
      "Payment account not found",
      404
    );
  }

  if (account.status !== "ACTIVE") {
    throw new FinancePaymentError(
      "Payment account is inactive"
    );
  }

  if (account.accountType !== "ASSET") {
    throw new FinancePaymentError(
      "Payment account must be an asset account"
    );
  }

  if (
    account.accountCategory !== "CASH" &&
    account.accountCategory !== "BANK"
  ) {
    throw new FinancePaymentError(
      "Payment account must be classified as CASH or BANK"
    );
  }

  return account;
};

// Validate the counterparty account.
const validateCounterpartyAccount = async (
  tx: PaymentDB,
  accountId: string,
  paymentAccountId: string
) => {
  if (accountId === paymentAccountId) {
    throw new FinancePaymentError(
      "Payment account and counterparty account must be different"
    );
  }

  const account = await tx.financeAccount.findUnique({
    where: { id: accountId },
    select: {
      id: true,
      code: true,
      name: true,
      accountType: true,
      status: true
    }
  });

  if (!account) {
    throw new FinancePaymentError(
      "Counterparty account not found",
      404
    );
  }

  if (account.status !== "ACTIVE") {
    throw new FinancePaymentError(
      "Counterparty account is inactive"
    );
  }

  return account;
};

// Create a pending payment.
export const createFinancePayment = async (
  tenantDB: PrismaClient,
  input: CreateFinancePaymentInput,
  createdByUserId?: string | null
) => {
  const amount = toMoney(input.amount);

  return withSerializableRetry(() =>
    tenantDB.$transaction(
      async tx => {
        const settings = await tx.financeSettings.findUnique({
          where: {
            key: "DEFAULT"
          }
        });

        if (!settings) {
          throw new FinancePaymentError(
            "Finance settings have not been configured"
          );
        }

        const baseCurrency = settings.baseCurrency.toUpperCase();
        const currency = (
          input.currency ?? baseCurrency
        ).toUpperCase();

        const exchangeRate = input.exchangeRate ?? 1;

        if (
          currency === baseCurrency &&
          exchangeRate !== 1
        ) {
          throw new FinancePaymentError(
            "Exchange rate must be 1 when payment currency matches the base currency"
          );
        }

        if (
          currency !== baseCurrency &&
          input.exchangeRate === undefined
        ) {
          throw new FinancePaymentError(
            "Exchange rate is required for foreign currency payments"
          );
        }

        await validatePaymentAccount(
          tx,
          input.accountId
        );

        return tx.financePayment.create({
          data: {
            paymentNumber: `PAY-${randomUUID()}`,
            direction: input.direction,
            method: input.method,
            status: "PENDING",
            paymentDate: input.paymentDate,
            amount,
            currency,
            exchangeRate,
            accountId: input.accountId,
            counterpartyName: input.counterpartyName,
            reference: input.reference,
            notes: input.notes,
            createdByUserId: createdByUserId ?? null
          },
          include: {
            account: true,
            journalEntry: true
          }
        });
      },
      {
        isolationLevel: "Serializable"
      }
    )
  );
};

// Get all payments with optional filters.
export const getFinancePayments = async (
  tenantDB: PrismaClient,
  filters: FinancePaymentQuery = {}
) => {
  const {
    direction,
    method,
    status,
    search,
    startDate,
    endDate
  } = filters;

  const paymentDateFilter: Prisma.DateTimeFilter = {};

  if (startDate !== undefined) {
    paymentDateFilter.gte = startDate;
  }

  if (endDate !== undefined) {
    const exclusiveEndDate = new Date(endDate);
    exclusiveEndDate.setDate(
      exclusiveEndDate.getDate() + 1
    );

    paymentDateFilter.lt = exclusiveEndDate;
  }

  return tenantDB.financePayment.findMany({
    where: {
      ...(direction !== undefined ? { direction } : {}),
      ...(method !== undefined ? { method } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(Object.keys(paymentDateFilter).length > 0
        ? { paymentDate: paymentDateFilter }
        : {}),
      ...(search
        ? {
            OR: [
              {
                paymentNumber: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                counterpartyName: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                reference: {
                  contains: search,
                  mode: "insensitive"
                }
              }
            ]
          }
        : {})
    },
    orderBy: {
      paymentDate: "desc"
    },
    include: {
      account: {
        select: {
          id: true,
          code: true,
          name: true,
          accountType: true,
          accountCategory: true
        }
      },
      journalEntry: {
        select: {
          id: true,
          entryNumber: true,
          status: true
        }
      }
    }
  });
};

// Get a payment by ID.
export const getFinancePaymentById = async (
  tenantDB: PrismaClient,
  paymentId: string
) => {
  const payment = await tenantDB.financePayment.findUnique({
    where: { id: paymentId },
    include: {
      account: true,
      journalEntry: {
        include: {
          fiscalYear: true,
          lines: {
            include: {
              account: true
            }
          }
        }
      }
    }
  });

  if (!payment) {
    throw new FinancePaymentError(
      "Payment not found",
      404
    );
  }

  return payment;
};

// Complete a pending payment and create its accounting entry.
export const completeFinancePayment = async (
  tenantDB: PrismaClient,
  paymentId: string,
  counterpartyAccountId: string,
  completedByUserId: string
) => {
  return withSerializableRetry(() =>
    tenantDB.$transaction(
      async tx => {
        const payment = await tx.financePayment.findUnique({
          where: { id: paymentId },
          include: {
            account: true
          }
        });

        if (!payment) {
          throw new FinancePaymentError(
            "Payment not found",
            404
          );
        }

        if (payment.status !== "PENDING") {
          throw new FinancePaymentError(
            "Only pending payments can be completed"
          );
        }

        if (payment.journalEntryId) {
          throw new FinancePaymentError(
            "This payment already has an accounting entry",
            409
          );
        }

        const paymentAccount = await validatePaymentAccount(
          tx,
          payment.accountId
        );

        const counterpartyAccount =
          await validateCounterpartyAccount(
            tx,
            counterpartyAccountId,
            payment.accountId
          );

        // Find an open fiscal year containing the payment date.
        const fiscalYear = await tx.financeFiscalYear.findFirst({
          where: {
            status: "OPEN",
            startDate: {
              lte: payment.paymentDate
            },
            endDate: {
              gte: payment.paymentDate
            }
          },
          orderBy: {
            startDate: "desc"
          }
        });

        if (!fiscalYear) {
          throw new FinancePaymentError(
            "No open fiscal year exists for this payment date"
          );
        }

        // Lock the fiscal year before creating the journal entry.
        await lockPaymentFiscalYear(
          tx,
          fiscalYear.id
        );

        // Re-check the fiscal year after acquiring the lock.
        const lockedFiscalYear =
          await tx.financeFiscalYear.findUnique({
            where: {
              id: fiscalYear.id
            }
          });

        if (
          !lockedFiscalYear ||
          lockedFiscalYear.status !== "OPEN"
        ) {
          throw new FinancePaymentError(
            "The fiscal year is closed. This payment cannot be completed."
          );
        }

        if (
          payment.paymentDate < lockedFiscalYear.startDate ||
          payment.paymentDate > lockedFiscalYear.endDate
        ) {
          throw new FinancePaymentError(
            "Payment date is outside the selected fiscal year"
          );
        }

        const settings = await tx.financeSettings.findUnique({
          where: {
            key: "DEFAULT"
          }
        });

        if (!settings) {
          throw new FinancePaymentError(
            "Finance settings have not been configured"
          );
        }

        const baseCurrency = settings.baseCurrency.toUpperCase();

        // Convert the payment amount into the tenant's base currency.
        const paymentAmount = new Prisma.Decimal(
          payment.amount.toString()
        );

        const exchangeRate = new Prisma.Decimal(
          payment.exchangeRate.toString()
        );

        const baseAmount = paymentAmount
          .mul(exchangeRate)
          .toDecimalPlaces(2);

        if (!baseAmount.isFinite() || baseAmount.lte(0)) {
          throw new FinancePaymentError(
            "Invalid converted payment amount"
          );
        }

        // RECEIPT:
        // Debit cash/bank, credit the counterparty account.
        //
        // PAYMENT:
        // Debit the counterparty account, credit cash/bank.
        const journalLines =
          payment.direction === "RECEIPT"
            ? [
                {
                  accountId: paymentAccount.id,
                  description: `Receipt ${payment.paymentNumber}`,
                  debit: baseAmount,
                  credit: new Prisma.Decimal(0)
                },
                {
                  accountId: counterpartyAccount.id,
                  description: `Receipt ${payment.paymentNumber}`,
                  debit: new Prisma.Decimal(0),
                  credit: baseAmount
                }
              ]
            : [
                {
                  accountId: counterpartyAccount.id,
                  description: `Payment ${payment.paymentNumber}`,
                  debit: baseAmount,
                  credit: new Prisma.Decimal(0)
                },
                {
                  accountId: paymentAccount.id,
                  description: `Payment ${payment.paymentNumber}`,
                  debit: new Prisma.Decimal(0),
                  credit: baseAmount
                }
              ];

        // Create the posted journal entry.
        const journalEntry = await tx.financeJournalEntry.create({
          data: {
            entryNumber: `JE-${randomUUID()}`,
            entryDate: payment.paymentDate,
            description: `${payment.direction} - ${payment.paymentNumber}`,
            reference: payment.reference ?? payment.paymentNumber,
            currency: payment.currency,
            exchangeRate: payment.exchangeRate,
            baseCurrency,
            fiscalYearId: lockedFiscalYear.id,
            status: "POSTED",
            createdByUserId: completedByUserId,
            postedByUserId: completedByUserId,
            postedAt: new Date(),
            lines: {
              create: journalLines
            }
          },
          include: {
            fiscalYear: true,
            lines: {
              include: {
                account: true
              }
            }
          }
        });

        // Mark payment completed and connect its journal entry.
        const updated = await tx.financePayment.updateMany({
          where: {
            id: paymentId,
            status: "PENDING",
            journalEntryId: null,
            updatedAt: payment.updatedAt
          },
          data: {
            status: "COMPLETED",
            journalEntryId: journalEntry.id
          }
        });

        if (updated.count !== 1) {
          throw new FinancePaymentError(
            "Payment has already been changed. Please reload it.",
            409
          );
        }

        return tx.financePayment.findUnique({
          where: {
            id: paymentId
          },
          include: {
            account: true,
            journalEntry: {
              include: {
                fiscalYear: true,
                lines: {
                  include: {
                    account: true
                  }
                }
              }
            }
          }
        });
      },
      {
        isolationLevel: "Serializable"
      }
    )
  );
};

// Cancel a pending payment.
export const cancelFinancePayment = async (
  tenantDB: PrismaClient,
  paymentId: string
) => {
  return withSerializableRetry(() =>
    tenantDB.$transaction(
      async tx => {
        const payment = await tx.financePayment.findUnique({
          where: { id: paymentId }
        });

        if (!payment) {
          throw new FinancePaymentError(
            "Payment not found",
            404
          );
        }

        if (payment.status !== "PENDING") {
          throw new FinancePaymentError(
            "Only pending payments can be cancelled"
          );
        }

        if (payment.journalEntryId) {
          throw new FinancePaymentError(
            "A payment with an accounting entry cannot be cancelled"
          );
        }

        const updated = await tx.financePayment.updateMany({
          where: {
            id: paymentId,
            status: "PENDING",
            journalEntryId: null,
            updatedAt: payment.updatedAt
          },
          data: {
            status: "CANCELLED"
          }
        });

        if (updated.count !== 1) {
          throw new FinancePaymentError(
            "Payment has already been changed. Please reload it.",
            409
          );
        }

        return tx.financePayment.findUnique({
          where: { id: paymentId },
          include: {
            account: true,
            journalEntry: true
          }
        });
      },
      {
        isolationLevel: "Serializable"
      }
    )
  );
};

// Mark a pending payment as failed.
export const failFinancePayment = async (
  tenantDB: PrismaClient,
  paymentId: string
) => {
  return withSerializableRetry(() =>
    tenantDB.$transaction(
      async tx => {
        const payment = await tx.financePayment.findUnique({
          where: { id: paymentId }
        });

        if (!payment) {
          throw new FinancePaymentError(
            "Payment not found",
            404
          );
        }

        if (payment.status !== "PENDING") {
          throw new FinancePaymentError(
            "Only pending payments can be marked as failed"
          );
        }

        if (payment.journalEntryId) {
          throw new FinancePaymentError(
            "A payment with an accounting entry cannot be marked as failed"
          );
        }

        const updated = await tx.financePayment.updateMany({
          where: {
            id: paymentId,
            status: "PENDING",
            journalEntryId: null,
            updatedAt: payment.updatedAt
          },
          data: {
            status: "FAILED"
          }
        });

        if (updated.count !== 1) {
          throw new FinancePaymentError(
            "Payment has already been changed. Please reload it.",
            409
          );
        }

        return tx.financePayment.findUnique({
          where: { id: paymentId },
          include: {
            account: true,
            journalEntry: true
          }
        });
      },
      {
        isolationLevel: "Serializable"
      }
    )
  );
};
