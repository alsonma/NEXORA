
import type {
  Prisma,
  PrismaClient
} from "../../generated/tenant-prisma/client.js";

import type {
  CreateFinanceJournalInput,
  UpdateFinanceJournalInput
} from "./finance-journal.validation.ts";

export class FinanceJournalError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FinanceJournalError";
    this.statusCode = statusCode;
  }
}

type FinanceDB = Prisma.TransactionClient;

type JournalLineInput = {
  accountId: string;
  description?: string | null;
  debit: number;
  credit: number;
};

// Convert amounts to integer cents.
const toCents = (amount: number): number => {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new FinanceJournalError("Invalid journal line amount");
  }

  const cents = Math.round(amount * 100);

  if (!Number.isSafeInteger(cents)) {
    throw new FinanceJournalError(
      "Journal amount exceeds the supported precision"
    );
  }

  return cents;
};

// Validate balanced journal lines.
const validateBalancedLines = (
  lines: { debit: number; credit: number }[]
) => {
  if (lines.length < 2) {
    throw new FinanceJournalError(
      "A journal entry must contain at least two lines"
    );
  }

  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of lines) {
    const debit = toCents(line.debit);
    const credit = toCents(line.credit);

    if ((debit > 0 && credit > 0) || (debit === 0 && credit === 0)) {
      throw new FinanceJournalError(
        "Each journal line must have either a debit or a credit"
      );
    }

    totalDebit += debit;
    totalCredit += credit;

    if (
      !Number.isSafeInteger(totalDebit) ||
      !Number.isSafeInteger(totalCredit)
    ) {
      throw new FinanceJournalError(
        "Journal total exceeds the supported precision"
      );
    }
  }

  if (totalDebit !== totalCredit || totalDebit <= 0) {
    throw new FinanceJournalError(
      "Total debit must equal total credit and must be greater than zero"
    );
  }
};

// Ensure a journal entry uses at least two different accounts.
const validateDistinctAccounts = (
  lines: { accountId: string }[]
) => {
  const uniqueAccountIds = new Set(
    lines.map(line => line.accountId)
  );

  if (uniqueAccountIds.size < 2) {
    throw new FinanceJournalError(
      "A journal entry must use at least two different accounts"
    );
  }
};

// Get the tenant's configured base currency.
const getTenantBaseCurrency = async (
  tx: FinanceDB
): Promise<string> => {
  const settings = await tx.financeSettings.upsert({
    where: { key: "DEFAULT" },
    create: { key: "DEFAULT" },
    update: {},
    select: {
      baseCurrency: true
    }
  });

  return settings.baseCurrency.toUpperCase();
};

// Resolve currency and exchange rate for a new journal.
const resolveCreateCurrency = (
  baseCurrency: string,
  currency?: string,
  exchangeRate?: number
) => {
  const transactionCurrency = (
    currency ?? baseCurrency
  ).toUpperCase();

  const rate = exchangeRate ?? (
    transactionCurrency === baseCurrency ? 1 : undefined
  );

  if (rate === undefined) {
    throw new FinanceJournalError(
      "An exchange rate is required for foreign currency transactions"
    );
  }

  if (
    transactionCurrency === baseCurrency &&
    rate !== 1
  ) {
    throw new FinanceJournalError(
      "Exchange rate must be 1 when transaction currency matches base currency"
    );
  }

  return {
    currency: transactionCurrency,
    exchangeRate: rate
  };
};

// Lock a fiscal year before validating or changing related journals.
const lockFiscalYear = async (
  tx: FinanceDB,
  fiscalYearId: string
): Promise<void> => {
  const lockedYears = await tx.$queryRaw<{ id: string }[]>`
    SELECT id
    FROM "FinanceFiscalYear"
    WHERE id = ${fiscalYearId}
    FOR UPDATE
  `;

  if (lockedYears.length === 0) {
    throw new FinanceJournalError(
      "Fiscal year not found",
      404
    );
  }
};

// Lock multiple fiscal years in a consistent order.
const lockFiscalYears = async (
  tx: FinanceDB,
  fiscalYearIds: string[]
): Promise<void> => {
  const uniqueIds = [...new Set(fiscalYearIds)].sort();

  for (const fiscalYearId of uniqueIds) {
    await lockFiscalYear(tx, fiscalYearId);
  }
};

// Generate a sequential journal number for the calendar year.
const generateJournalEntryNumber = async (
  tx: FinanceDB,
  entryDate: Date
): Promise<string> => {
  const year = entryDate.getUTCFullYear();
  const prefix = `JV-${year}-`;

  // Serialize number generation for this calendar year.
  await tx.$queryRaw`
    SELECT 1 AS locked
    FROM (
      SELECT pg_advisory_xact_lock(
        hashtext('nexora-finance-journal-numbering'),
        ${year}
      )
    ) AS lock_result
  `;

  // Find existing journal numbers for this year.
  const existingEntries = await tx.financeJournalEntry.findMany({
    where: {
      entryNumber: {
        startsWith: prefix
      }
    },
    select: {
      entryNumber: true
    }
  });

  let highestNumber = 0;

  for (const entry of existingEntries) {
    const match = entry.entryNumber.match(
      new RegExp(`^JV-${year}-(\\d+)$`)
    );

    if (match) {
      highestNumber = Math.max(
        highestNumber,
        Number(match[1])
      );
    }
  }

  return `${prefix}${String(highestNumber + 1).padStart(4, "0")}`;
};

// Validate fiscal year inside the active transaction.
const validateFiscalYear = async (
  tx: FinanceDB,
  fiscalYearId: string,
  entryDate: Date
) => {
  const fiscalYear = await tx.financeFiscalYear.findUnique({
    where: { id: fiscalYearId }
  });

  if (!fiscalYear) {
    throw new FinanceJournalError("Fiscal year not found", 404);
  }

  if (fiscalYear.status !== "OPEN") {
    throw new FinanceJournalError(
      "Cannot create or post entries in a closed fiscal year"
    );
  }

  if (
    entryDate < fiscalYear.startDate ||
    entryDate > fiscalYear.endDate
  ) {
    throw new FinanceJournalError(
      "Journal entry date must fall within the selected fiscal year"
    );
  }
};

// Validate accounts inside the active transaction.
const validateAccounts = async (
  tx: FinanceDB,
  lines: { accountId: string }[]
) => {
  const accountIds = [
    ...new Set(lines.map(line => line.accountId))
  ];

  const accounts = await tx.financeAccount.findMany({
    where: {
      id: { in: accountIds }
    },
    select: {
      id: true,
      status: true
    }
  });

  if (accounts.length !== accountIds.length) {
    throw new FinanceJournalError(
      "One or more finance accounts do not exist",
      404
    );
  }

  if (accounts.some(account => account.status !== "ACTIVE")) {
    throw new FinanceJournalError(
      "Journal entries cannot use inactive accounts"
    );
  }
};

// Convert existing database lines into input-compatible lines.
const getExistingLines = (
  lines: {
    accountId: string;
    description: string | null;
    debit: Prisma.Decimal;
    credit: Prisma.Decimal;
  }[]
): JournalLineInput[] => {
  return lines.map(line => ({
    accountId: line.accountId,
    description: line.description,
    debit: Number(line.debit),
    credit: Number(line.credit)
  }));
};


/**
 * Create a draft journal using an existing transaction.
 * Does not open a new transaction.
 */
export const createFinanceJournalInTransaction = async (
  tx: FinanceDB,
  input: CreateFinanceJournalInput,
  createdByUserId?: string | null
) => {
  validateBalancedLines(input.lines);
  validateDistinctAccounts(input.lines);

  const baseCurrency = await getTenantBaseCurrency(tx);

  const currencyDetails = resolveCreateCurrency(
    baseCurrency,
    input.currency,
    input.exchangeRate
  );

  await lockFiscalYear(tx, input.fiscalYearId);

  await validateFiscalYear(
    tx,
    input.fiscalYearId,
    input.entryDate
  );

  await validateAccounts(tx, input.lines);

  const entryNumber = await generateJournalEntryNumber(
    tx,
    input.entryDate
  );

  return tx.financeJournalEntry.create({
    data: {
      entryNumber,
      entryDate: input.entryDate,
      description: input.description,
      reference: input.reference,
      currency: currencyDetails.currency,
      exchangeRate: currencyDetails.exchangeRate,
      baseCurrency,
      fiscalYearId: input.fiscalYearId,
      createdByUserId: createdByUserId ?? null,
      status: "DRAFT",
      lines: {
        create: input.lines.map(line => ({
          accountId: line.accountId,
          description: line.description,
          debit: line.debit,
          credit: line.credit
        }))
      }
    },
    include: {
      lines: {
        include: {
          account: {
            select: {
              id: true,
              code: true,
              name: true,
              accountType: true
            }
          }
        }
      },
      fiscalYear: true
    }
  });
};


/**
 * Post a draft journal using an existing transaction.
 * Does not open a new transaction.
 */
export const postFinanceJournalInTransaction = async (
  tx: FinanceDB,
  journalId: string,
  postedByUserId: string
) => {
  const initialJournal =
    await tx.financeJournalEntry.findUnique({
      where: { id: journalId },
      select: {
        id: true,
        fiscalYearId: true
      }
    });

  if (!initialJournal) {
    throw new FinanceJournalError(
      "Journal entry not found",
      404
    );
  }

  await lockFiscalYear(tx, initialJournal.fiscalYearId);

  const journal = await tx.financeJournalEntry.findUnique({
    where: { id: journalId },
    include: { lines: true }
  });

  if (!journal) {
    throw new FinanceJournalError(
      "Journal entry not found",
      404
    );
  }

  if (journal.status !== "DRAFT") {
    throw new FinanceJournalError(
      "Only draft journal entries can be posted"
    );
  }

  if (journal.fiscalYearId !== initialJournal.fiscalYearId) {
    throw new FinanceJournalError(
      "Journal fiscal year changed. Please reload it.",
      409
    );
  }

  const existingLines = getExistingLines(journal.lines);

  validateBalancedLines(existingLines);
  validateDistinctAccounts(existingLines);

  await validateFiscalYear(
    tx,
    journal.fiscalYearId,
    journal.entryDate
  );

  await validateAccounts(tx, journal.lines);

  const updated = await tx.financeJournalEntry.updateMany({
    where: {
      id: journalId,
      status: "DRAFT",
      updatedAt: journal.updatedAt,
      fiscalYearId: initialJournal.fiscalYearId
    },
    data: {
      status: "POSTED",
      postedByUserId,
      postedAt: new Date()
    }
  });

  if (updated.count !== 1) {
    throw new FinanceJournalError(
      "Journal entry has already been changed. Please reload it.",
      409
    );
  }

  return tx.financeJournalEntry.findUnique({
    where: { id: journalId },
    include: {
      fiscalYear: true,
      lines: {
        include: {
          account: true
        }
      }
    }
  });
};


/**
 * Create and post a journal in the caller's transaction.
 * Any failure rolls back both operations when the outer
 * transaction is rolled back.
 */
export const createAndPostFinanceJournalInTransaction = async (
  tx: FinanceDB,
  input: CreateFinanceJournalInput,
  userId: string
) => {
  const journal = await createFinanceJournalInTransaction(
    tx,
    input,
    userId
  );

  return postFinanceJournalInTransaction(
    tx,
    journal.id,
    userId
  );
};


// Create a draft journal entry.
export const createFinanceJournal = async (
  tenantDB: PrismaClient,
  input: CreateFinanceJournalInput,
  createdByUserId?: string | null
) => {
  return tenantDB.$transaction(
    async tx => {
      return createFinanceJournalInTransaction(
        tx,
        input,
        createdByUserId
      );
    },
    {
      isolationLevel: "ReadCommitted"
    }
  );
};


// Get all journal entries.
export const getFinanceJournals = async (
  tenantDB: PrismaClient
) => {
  return tenantDB.financeJournalEntry.findMany({
    orderBy: {
      entryDate: "desc"
    },
    include: {
      fiscalYear: {
        select: {
          id: true,
          name: true
        }
      },
      lines: {
        include: {
          account: {
            select: {
              id: true,
              code: true,
              name: true
            }
          }
        }
      }
    }
  });
};


// Get a journal entry by ID.
export const getFinanceJournalById = async (
  tenantDB: PrismaClient,
  journalId: string
) => {
  const journal = await tenantDB.financeJournalEntry.findUnique({
    where: { id: journalId },
    include: {
      fiscalYear: true,
      lines: {
        include: {
          account: true
        }
      },
      reversalEntry: true,
      reversedFrom: true
    }
  });

  if (!journal) {
    throw new FinanceJournalError(
      "Journal entry not found",
      404
    );
  }

  return journal;
};


// Update a draft journal entry.
export const updateFinanceJournal = async (
  tenantDB: PrismaClient,
  journalId: string,
  input: UpdateFinanceJournalInput
) => {
  return tenantDB.$transaction(
    async tx => {
      const initialJournal =
        await tx.financeJournalEntry.findUnique({
          where: { id: journalId },
          select: {
            id: true,
            status: true,
            fiscalYearId: true
          }
        });

      if (!initialJournal) {
        throw new FinanceJournalError(
          "Journal entry not found",
          404
        );
      }

      if (initialJournal.status !== "DRAFT") {
        throw new FinanceJournalError(
          "Only draft journal entries can be updated"
        );
      }

      const targetFiscalYearId =
        input.fiscalYearId ?? initialJournal.fiscalYearId;

      await lockFiscalYears(tx, [
        initialJournal.fiscalYearId,
        targetFiscalYearId
      ]);

      const journal = await tx.financeJournalEntry.findUnique({
        where: { id: journalId },
        include: { lines: true }
      });

      if (!journal) {
        throw new FinanceJournalError(
          "Journal entry not found",
          404
        );
      }

      if (journal.status !== "DRAFT") {
        throw new FinanceJournalError(
          "Only draft journal entries can be updated"
        );
      }

      if (journal.fiscalYearId !== initialJournal.fiscalYearId) {
        throw new FinanceJournalError(
          "Journal fiscal year changed. Please reload it.",
          409
        );
      }

      const entryDate = input.entryDate ?? journal.entryDate;
      const fiscalYearId = input.fiscalYearId ?? journal.fiscalYearId;

      await validateFiscalYear(
        tx,
        fiscalYearId,
        entryDate
      );

      const lines = input.lines ?? getExistingLines(journal.lines);

      validateBalancedLines(lines);
      validateDistinctAccounts(lines);
      await validateAccounts(tx, lines);

      const baseCurrency = journal.baseCurrency.toUpperCase();

      const currency = (
        input.currency ?? journal.currency
      ).toUpperCase();

      let exchangeRate: number;

      if (input.exchangeRate !== undefined) {
        exchangeRate = input.exchangeRate;
      } else if (
        input.currency !== undefined &&
        input.currency !== journal.currency
      ) {
        if (currency === baseCurrency) {
          exchangeRate = 1;
        } else {
          throw new FinanceJournalError(
            "An exchange rate is required when changing to a foreign currency"
          );
        }
      } else {
        exchangeRate = Number(journal.exchangeRate);
      }

      if (
        !Number.isFinite(exchangeRate) ||
        exchangeRate <= 0
      ) {
        throw new FinanceJournalError(
          "Invalid exchange rate"
        );
      }

      if (
        currency === baseCurrency &&
        exchangeRate !== 1
      ) {
        throw new FinanceJournalError(
          "Exchange rate must be 1 when transaction currency matches base currency"
        );
      }

      const claimed = await tx.financeJournalEntry.updateMany({
        where: {
          id: journalId,
          status: "DRAFT",
          updatedAt: journal.updatedAt,
          fiscalYearId: journal.fiscalYearId
        },
        data: {
          updatedAt: new Date()
        }
      });

      if (claimed.count !== 1) {
        throw new FinanceJournalError(
          "Journal entry was changed by another request. Please reload it.",
          409
        );
      }

      if (input.lines !== undefined) {
        await tx.financeJournalLine.deleteMany({
          where: { journalEntryId: journalId }
        });

        await tx.financeJournalLine.createMany({
          data: input.lines.map(line => ({
            journalEntryId: journalId,
            accountId: line.accountId,
            description: line.description,
            debit: line.debit,
            credit: line.credit
          }))
        });
      }

      return tx.financeJournalEntry.update({
        where: { id: journalId },
        data: {
          entryDate,
          fiscalYearId,
          currency,
          exchangeRate,

          ...(input.description !== undefined
            ? { description: input.description }
            : {}),

          ...(input.reference !== undefined
            ? { reference: input.reference }
            : {})
        },
        include: {
          lines: {
            include: {
              account: true
            }
          },
          fiscalYear: true
        }
      });
    },
    {
      isolationLevel: "Serializable"
    }
  );
};


// Post a draft journal entry.
export const postFinanceJournal = async (
  tenantDB: PrismaClient,
  journalId: string,
  postedByUserId: string
) => {
  return tenantDB.$transaction(
    async tx => {
      return postFinanceJournalInTransaction(
        tx,
        journalId,
        postedByUserId
      );
    },
    {
      isolationLevel: "Serializable"
    }
  );
};


// Reverse a posted journal entry.
export const reverseFinanceJournal = async (
  tenantDB: PrismaClient,
  journalId: string,
  reversalDate: Date,
  reversalFiscalYearId: string,
  reversedByUserId: string
) => {
  return tenantDB.$transaction(
    async tx => {
      const original = await tx.financeJournalEntry.findUnique({
        where: { id: journalId },
        include: {
          lines: true,
          reversalEntry: {
            select: {
              id: true,
              entryNumber: true
            }
          }
        }
      });

      if (!original) {
        throw new FinanceJournalError(
          "Journal entry not found",
          404
        );
      }

      if (original.status !== "POSTED") {
        throw new FinanceJournalError(
          "Only posted journal entries can be reversed"
        );
      }

      if (original.reversalEntry) {
        throw new FinanceJournalError(
          "This journal entry has already been reversed"
        );
      }

      await lockFiscalYear(
        tx,
        reversalFiscalYearId
      );

      await validateFiscalYear(
        tx,
        reversalFiscalYearId,
        reversalDate
      );

      await validateAccounts(
        tx,
        original.lines
      );

      validateBalancedLines(
        getExistingLines(original.lines)
      );

      // Intentionally do not validate distinct accounts here.
      // Historical entries must remain reversible.

      const entryNumber = await generateJournalEntryNumber(
        tx,
        reversalDate
      );

      const reversal = await tx.financeJournalEntry.create({
        data: {
          entryNumber,
          entryDate: reversalDate,
          description: `Reversal of ${original.entryNumber}`,
          reference: original.reference,
          currency: original.currency,
          exchangeRate: original.exchangeRate,
          baseCurrency: original.baseCurrency,
          fiscalYearId: reversalFiscalYearId,
          createdByUserId: reversedByUserId,
          postedByUserId: reversedByUserId,
          postedAt: new Date(),
          status: "POSTED",
          reversedFromId: original.id,
          lines: {
            create: original.lines.map(line => ({
              accountId: line.accountId,
              description: line.description,
              debit: line.credit,
              credit: line.debit
            }))
          }
        },
        include: {
          fiscalYear: true,
          lines: {
            include: {
              account: true
            }
          },
          reversedFrom: true
        }
      });

      const updated = await tx.financeJournalEntry.updateMany({
        where: {
          id: original.id,
          status: "POSTED",
          reversedFromId: null
        },
        data: {
          status: "REVERSED"
        }
      });

      if (updated.count !== 1) {
        throw new FinanceJournalError(
          "Journal entry has already been changed. Please reload it.",
          409
        );
      }

      return reversal;
    },
    {
      isolationLevel: "ReadCommitted"
    }
  );
};
