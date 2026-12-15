
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  createFinanceAccountSchema,
  updateFinanceAccountSchema
} from "./finance-account.validation.js";

import {
  createFinanceAccount,
  getFinanceAccounts,
  getFinanceAccountById,
  updateFinanceAccount
} from "./finance-account.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

// Get all accounts.
export const getFinanceAccountsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const accountType = req.query.accountType;
    const status = req.query.status;
    const search = req.query.search;

    const validAccountTypes = [
      "ASSET",
      "LIABILITY",
      "EQUITY",
      "INCOME",
      "EXPENSE"
    ];

    const validStatuses = ["ACTIVE", "INACTIVE"];

    if (
      accountType !== undefined &&
      (typeof accountType !== "string" ||
        !validAccountTypes.includes(accountType))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid account type"
      });
    }

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !validStatuses.includes(status))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid account status"
      });
    }

    if (search !== undefined && typeof search !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid search value"
      });
    }

    const accounts = await getFinanceAccounts(getTenantDB(req), {
      accountType: accountType as
        | "ASSET"
        | "LIABILITY"
        | "EQUITY"
        | "INCOME"
        | "EXPENSE"
        | undefined,
      status: status as "ACTIVE" | "INACTIVE" | undefined,
      search: typeof search === "string" ? search.trim() : undefined
    });

    return res.status(200).json({
      success: true,
      message: "Finance accounts retrieved successfully",
      data: accounts
    });
  } catch (error) {
    next(error);
  }
};

// Get account by ID.
export const getFinanceAccountByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const account = await getFinanceAccountById(
      getTenantDB(req),
      req.params.accountId as string
    );

    return res.status(200).json({
      success: true,
      message: "Finance account retrieved successfully",
      data: account
    });
  } catch (error) {
    next(error);
  }
};

// Create account.
export const createFinanceAccountController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createFinanceAccountSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid finance account",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const account = await createFinanceAccount(
      getTenantDB(req),
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Finance account created successfully",
      data: account
    });
  } catch (error) {
    next(error);
  }
};

// Update account.
export const updateFinanceAccountController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateFinanceAccountSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid finance account update",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const account = await updateFinanceAccount(
      getTenantDB(req),
      req.params.accountId as string,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Finance account updated successfully",
      data: account
    });
  } catch (error) {
    next(error);
  }
};
