
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  createFinanceJournalSchema,
  updateFinanceJournalSchema,
  reverseFinanceJournalSchema
} from "./finance-journal.validation.js";

import {
  createFinanceJournal,
  getFinanceJournals,
  getFinanceJournalById,
  updateFinanceJournal,
  postFinanceJournal,
  reverseFinanceJournal
} from "./finance-journal.service.js";

import type { AuthRequest } from "../auth/auth.middleware.js";

type TenantRequest = AuthRequest & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

const getUserId = (req: Request): string => {
  const user = (req as TenantRequest).user;

  if (!user?.userId) {
    throw new Error("Authenticated user ID is unavailable");
  }

  return user.userId;
};

// Get all journal entries.
export const getFinanceJournalsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const journals = await getFinanceJournals(getTenantDB(req));

    return res.status(200).json({
      success: true,
      message: "Journal entries retrieved successfully",
      data: journals
    });
  } catch (error) {
    next(error);
  }
};

// Get journal entry by ID.
export const getFinanceJournalByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const journal = await getFinanceJournalById(
      getTenantDB(req),
      req.params.journalId as string
    );

    return res.status(200).json({
      success: true,
      message: "Journal entry retrieved successfully",
      data: journal
    });
  } catch (error) {
    next(error);
  }
};

// Create draft journal entry.
export const createFinanceJournalController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createFinanceJournalSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid journal entry",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const journal = await createFinanceJournal(
      getTenantDB(req),
      validation.data,
      getUserId(req)
    );

    return res.status(201).json({
      success: true,
      message: "Draft journal entry created successfully",
      data: journal
    });
  } catch (error) {
    next(error);
  }
};

// Update draft journal entry.
export const updateFinanceJournalController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateFinanceJournalSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid journal entry update",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const journal = await updateFinanceJournal(
      getTenantDB(req),
      req.params.journalId as string,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Draft journal entry updated successfully",
      data: journal
    });
  } catch (error) {
    next(error);
  }
};

// Post journal entry.
export const postFinanceJournalController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const journal = await postFinanceJournal(
      getTenantDB(req),
      req.params.journalId as string,
      getUserId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Journal entry posted successfully",
      data: journal
    });
  } catch (error) {
    next(error);
  }
};

// Reverse a posted journal entry.
export const reverseFinanceJournalController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = reverseFinanceJournalSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid journal reversal request",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const journal = await reverseFinanceJournal(
      getTenantDB(req),
      req.params.journalId as string,
      validation.data.reversalDate,
      validation.data.reversalFiscalYearId,
      getUserId(req)
    );

    return res.status(201).json({
      success: true,
      message: "Journal entry reversed successfully",
      data: journal
    });
  } catch (error) {
    next(error);
  }
};
