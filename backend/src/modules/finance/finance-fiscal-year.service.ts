
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  CreateFinanceFiscalYearInput,
  UpdateFinanceFiscalYearStatusInput
} from "./finance-fiscal-year.validation.js";

export class FinanceFiscalYearError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FinanceFiscalYearError";
    this.statusCode = statusCode;
  }
}

// Normalize dates to UTC calendar dates.
const normalizeDate = (date: Date): Date => {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    )
  );
};

// Create a fiscal year.
export const createFinanceFiscalYear = async (
  tenantDB: PrismaClient,
  input: CreateFinanceFiscalYearInput
) => {
  const startDate = normalizeDate(new Date(input.startDate));
  const endDate = normalizeDate(new Date(input.endDate));

  if (startDate >= endDate) {
    throw new FinanceFiscalYearError(
      "Fiscal year end date must be after its start date"
    );
  }

  return tenantDB.$transaction(async tx => {
    // Serialize fiscal-year creation within this tenant database.
    await tx.$queryRaw`
  SELECT 1 AS locked
  FROM (
    SELECT pg_advisory_xact_lock(20261213, 1)
  ) AS lock_result
`;

    const overlappingYear = await tx.financeFiscalYear.findFirst({
      where: {
        startDate: { lte: endDate },
        endDate: { gte: startDate }
      }
    });

    if (overlappingYear) {
      throw new FinanceFiscalYearError(
        `This fiscal year overlaps with "${overlappingYear.name}"`,
        409
      );
    }

    return tx.financeFiscalYear.create({
      data: {
        name: input.name,
        startDate,
        endDate
      }
    });
  });
};

// Get all fiscal years.
export const getFinanceFiscalYears = async (
  tenantDB: PrismaClient
) => {
  return tenantDB.financeFiscalYear.findMany({
    orderBy: {
      startDate: "desc"
    },
    include: {
      _count: {
        select: {
          journalEntries: true
        }
      }
    }
  });
};

// Get fiscal year by ID.
export const getFinanceFiscalYearById = async (
  tenantDB: PrismaClient,
  fiscalYearId: string
) => {
  const fiscalYear = await tenantDB.financeFiscalYear.findUnique({
    where: { id: fiscalYearId },
    include: {
      _count: {
        select: {
          journalEntries: true
        }
      }
    }
  });

  if (!fiscalYear) {
    throw new FinanceFiscalYearError(
      "Fiscal year not found",
      404
    );
  }

  return fiscalYear;
};

// Open or close a fiscal year.
export const updateFinanceFiscalYearStatus = async (
  tenantDB: PrismaClient,
  fiscalYearId: string,
  input: UpdateFinanceFiscalYearStatusInput
) => {
  return tenantDB.$transaction(async tx => {
    // Lock this fiscal-year row.
    // Journal posting must acquire the same lock.
    const lockedYears = await tx.$queryRaw<
      { id: string }[]
    >`
      SELECT id
      FROM "FinanceFiscalYear"
      WHERE id = ${fiscalYearId}
      FOR UPDATE
    `;

    if (lockedYears.length === 0) {
      throw new FinanceFiscalYearError(
        "Fiscal year not found",
        404
      );
    }

    const fiscalYear = await tx.financeFiscalYear.findUnique({
      where: { id: fiscalYearId }
    });

    if (!fiscalYear) {
      throw new FinanceFiscalYearError(
        "Fiscal year not found",
        404
      );
    }

    if (fiscalYear.status === input.status) {
      throw new FinanceFiscalYearError(
        `Fiscal year is already ${input.status.toLowerCase()}`
      );
    }

    if (input.status === "CLOSED") {
      const draftEntries = await tx.financeJournalEntry.count({
        where: {
          fiscalYearId,
          status: "DRAFT"
        }
      });

      if (draftEntries > 0) {
        throw new FinanceFiscalYearError(
          "Cannot close a fiscal year while draft journal entries exist"
        );
      }
    }

    return tx.financeFiscalYear.update({
      where: { id: fiscalYearId },
      data: {
        status: input.status
      }
    });
  });
};
