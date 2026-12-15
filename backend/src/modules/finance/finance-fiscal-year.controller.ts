
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  createFinanceFiscalYearSchema,
  updateFinanceFiscalYearStatusSchema
} from "./finance-fiscal-year.validation.js";

import {
  createFinanceFiscalYear,
  getFinanceFiscalYears,
  getFinanceFiscalYearById,
  updateFinanceFiscalYearStatus
} from "./finance-fiscal-year.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

// Get all fiscal years.
export const getFinanceFiscalYearsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const fiscalYears = await getFinanceFiscalYears(getTenantDB(req));

    return res.status(200).json({
      success: true,
      message: "Fiscal years retrieved successfully",
      data: fiscalYears
    });
  } catch (error) {
    next(error);
  }
};

// Get fiscal year by ID.
export const getFinanceFiscalYearByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const fiscalYear = await getFinanceFiscalYearById(
      getTenantDB(req),
      req.params.fiscalYearId as string
    );

    return res.status(200).json({
      success: true,
      message: "Fiscal year retrieved successfully",
      data: fiscalYear
    });
  } catch (error) {
    next(error);
  }
};

// Create fiscal year.
export const createFinanceFiscalYearController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createFinanceFiscalYearSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid fiscal year",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const fiscalYear = await createFinanceFiscalYear(
      getTenantDB(req),
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Fiscal year created successfully",
      data: fiscalYear
    });
  } catch (error) {
    next(error);
  }
};

// Open or close fiscal year.
export const updateFinanceFiscalYearStatusController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateFinanceFiscalYearStatusSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid fiscal year status",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const fiscalYear = await updateFinanceFiscalYearStatus(
      getTenantDB(req),
      req.params.fiscalYearId as string,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Fiscal year status updated successfully",
      data: fiscalYear
    });
  } catch (error) {
    next(error);
  }
};
