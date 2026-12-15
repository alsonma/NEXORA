
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  CreateFinanceAccountInput,
  UpdateFinanceAccountInput,
  FinanceAccountListQuery
} from "./finance-account.validation.js";

export class FinanceAccountError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FinanceAccountError";
    this.statusCode = statusCode;
  }
}

// Validate account category against account type.
const validateAccountCategory = (
  accountType: string,
  accountCategory: string
) => {
  if (
    accountCategory !== "OTHER" &&
    accountType !== "ASSET"
  ) {
    throw new FinanceAccountError(
      `${accountCategory} accounts must have the ASSET account type`
    );
  }
};

// Create a financial account.
export const createFinanceAccount = async (
  tenantDB: PrismaClient,
  input: CreateFinanceAccountInput
) => {
  validateAccountCategory(
    input.accountType,
    input.accountCategory
  );

  const existingAccount = await tenantDB.financeAccount.findUnique({
    where: { code: input.code }
  });

  if (existingAccount) {
    throw new FinanceAccountError(
      "An account with this code already exists",
      409
    );
  }

  if (input.parentAccountId) {
    const parentAccount = await tenantDB.financeAccount.findUnique({
      where: { id: input.parentAccountId }
    });

    if (!parentAccount) {
      throw new FinanceAccountError("Parent account not found", 404);
    }

    if (parentAccount.status !== "ACTIVE") {
      throw new FinanceAccountError(
        "Cannot use an inactive account as a parent"
      );
    }
  }

  return tenantDB.financeAccount.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description,
      accountType: input.accountType,
      accountCategory: input.accountCategory,
      parentAccountId: input.parentAccountId
    },
    include: {
      parentAccount: {
        select: {
          id: true,
          code: true,
          name: true
        }
      }
    }
  });
};

// Get all financial accounts.
export const getFinanceAccounts = async (
  tenantDB: PrismaClient,
  filters?: FinanceAccountListQuery
) => {
  return tenantDB.financeAccount.findMany({
    where: {
      ...(filters?.accountType && {
        accountType: filters.accountType
      }),
      ...(filters?.accountCategory && {
        accountCategory: filters.accountCategory
      }),
      ...(filters?.status && {
        status: filters.status
      }),
      ...(filters?.parentAccountId && {
        parentAccountId: filters.parentAccountId
      }),
      ...(filters?.search && {
        OR: [
          {
            code: {
              contains: filters.search,
              mode: "insensitive"
            }
          },
          {
            name: {
              contains: filters.search,
              mode: "insensitive"
            }
          }
        ]
      })
    },
    include: {
      parentAccount: {
        select: {
          id: true,
          code: true,
          name: true
        }
      },
      _count: {
        select: {
          childAccounts: true,
          journalLines: true
        }
      }
    },
    orderBy: {
      code: "asc"
    }
  });
};

// Get one financial account.
export const getFinanceAccountById = async (
  tenantDB: PrismaClient,
  accountId: string
) => {
  const account = await tenantDB.financeAccount.findUnique({
    where: { id: accountId },
    include: {
      parentAccount: true,
      childAccounts: true,
      _count: {
        select: {
          journalLines: true
        }
      }
    }
  });

  if (!account) {
    throw new FinanceAccountError("Finance account not found", 404);
  }

  return account;
};

// Update a financial account.
export const updateFinanceAccount = async (
  tenantDB: PrismaClient,
  accountId: string,
  input: UpdateFinanceAccountInput
) => {
  const account = await tenantDB.financeAccount.findUnique({
    where: { id: accountId }
  });

  if (!account) {
    throw new FinanceAccountError("Finance account not found", 404);
  }

  if (account.isSystemAccount) {
    throw new FinanceAccountError(
      "System accounts cannot be modified",
      403
    );
  }

  const nextAccountType = input.accountType ?? account.accountType;
  const nextAccountCategory =
    input.accountCategory ?? account.accountCategory;

  validateAccountCategory(
    nextAccountType,
    nextAccountCategory
  );

  if (
    input.accountType &&
    input.accountType !== account.accountType
  ) {
    const journalLinesCount = await tenantDB.financeJournalLine.count({
      where: { accountId }
    });

    if (journalLinesCount > 0) {
      throw new FinanceAccountError(
        "Account type cannot be changed because this account has journal history"
      );
    }
  }

  if (input.code && input.code !== account.code) {
    const existingAccount = await tenantDB.financeAccount.findUnique({
      where: { code: input.code }
    });

    if (existingAccount) {
      throw new FinanceAccountError(
        "An account with this code already exists",
        409
      );
    }
  }

  if (input.parentAccountId !== undefined && input.parentAccountId !== null) {
    if (input.parentAccountId === accountId) {
      throw new FinanceAccountError(
        "An account cannot be its own parent"
      );
    }

    const parentAccount = await tenantDB.financeAccount.findUnique({
      where: { id: input.parentAccountId }
    });

    if (!parentAccount) {
      throw new FinanceAccountError("Parent account not found", 404);
    }

    if (parentAccount.status !== "ACTIVE") {
      throw new FinanceAccountError(
        "Cannot use an inactive account as a parent"
      );
    }

    // Prevent circular account hierarchy.
    let currentParentId: string | null = parentAccount.parentAccountId;

    while (currentParentId) {
      if (currentParentId === accountId) {
        throw new FinanceAccountError(
          "This change would create a circular account hierarchy"
        );
      }

      const ancestor = await tenantDB.financeAccount.findUnique({
        where: { id: currentParentId },
        select: { parentAccountId: true }
      });

      currentParentId = ancestor?.parentAccountId ?? null;
    }
  }

  if (input.status === "INACTIVE") {
    const [childrenCount, journalLinesCount] = await Promise.all([
      tenantDB.financeAccount.count({
        where: { parentAccountId: accountId }
      }),
      tenantDB.financeJournalLine.count({
        where: { accountId }
      })
    ]);

    if (childrenCount > 0) {
      throw new FinanceAccountError(
        "Move or remove child accounts before deactivating this account"
      );
    }

    if (journalLinesCount > 0) {
      throw new FinanceAccountError(
        "Accounts with journal history cannot be deactivated"
      );
    }
  }

  const { parentAccountId, ...otherFields } = input;

  return tenantDB.financeAccount.update({
    where: { id: accountId },
    data: {
      ...otherFields,
      ...(parentAccountId !== undefined && {
        parentAccount: parentAccountId
          ? { connect: { id: parentAccountId } }
          : { disconnect: true }
      })
    },
    include: {
      parentAccount: {
        select: {
          id: true,
          code: true,
          name: true
        }
      }
    }
  });
};
