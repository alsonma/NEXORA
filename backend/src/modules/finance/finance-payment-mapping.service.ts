
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  FinancePaymentMappingInput
} from "./finance-payment-mapping.validation.js";

export class FinancePaymentMappingError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FinancePaymentMappingError";
    this.statusCode = statusCode;
  }
}

const validatePaymentAccount = async (
  tenantDB: PrismaClient,
  accountId: string,
  paymentMethod: string
) => {
  const account = await tenantDB.financeAccount.findUnique({
    where: { id: accountId },
    select: {
      id: true,
      code: true,
      name: true,
      accountType: true,
      accountCategory: true,
      status: true
    }
  });

  if (!account) {
    throw new FinancePaymentMappingError(
      `${paymentMethod} account not found`,
      404
    );
  }

  if (account.status !== "ACTIVE") {
    throw new FinancePaymentMappingError(
      `${paymentMethod} account must be active`
    );
  }

  if (
    account.accountType !== "ASSET" ||
    !["CASH", "BANK"].includes(account.accountCategory)
  ) {
    throw new FinancePaymentMappingError(
      `${paymentMethod} must use an active Cash or Bank account`
    );
  }

  return account;
};

// Get payment mapping.
export const getFinancePaymentMapping = async (
  tenantDB: PrismaClient
) => {
  return tenantDB.financePaymentMapping.findUnique({
    where: { key: "DEFAULT" },
    include: {
      cashAccount: true,
      bankTransferAccount: true,
      upiAccount: true,
      chequeAccount: true,
      cardAccount: true,
      otherAccount: true
    }
  });
};

// Save payment mapping.
export const saveFinancePaymentMapping = async (
  tenantDB: PrismaClient,
  input: FinancePaymentMappingInput
) => {
  const accountFields = [
    ["cashAccountId", "Cash"],
    ["bankTransferAccountId", "Bank transfer"],
    ["upiAccountId", "UPI"],
    ["chequeAccountId", "Cheque"],
    ["cardAccountId", "Card"],
    ["otherAccountId", "Other payment"]
  ] as const;

  await Promise.all(
    accountFields.map(([field, method]) =>
      validatePaymentAccount(
        tenantDB,
        input[field],
        method
      )
    )
  );

  return tenantDB.financePaymentMapping.upsert({
    where: { key: "DEFAULT" },
    create: {
      key: "DEFAULT",
      ...input
    },
    update: {
      ...input
    },
    include: {
      cashAccount: true,
      bankTransferAccount: true,
      upiAccount: true,
      chequeAccount: true,
      cardAccount: true,
      otherAccount: true
    }
  });
};
