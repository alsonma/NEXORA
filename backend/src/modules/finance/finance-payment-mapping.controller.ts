
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  financePaymentMappingSchema
} from "./finance-payment-mapping.validation.js";

import {
  FinancePaymentMappingError,
  getFinancePaymentMapping,
  saveFinancePaymentMapping
} from "./finance-payment-mapping.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

// Get payment mapping.
export const getFinancePaymentMappingController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const mapping = await getFinancePaymentMapping(
      getTenantDB(req)
    );

    return res.status(200).json({
      success: true,
      message: "Finance payment mapping retrieved successfully",
      data: mapping
    });
  } catch (error) {
    next(error);
  }
};

// Save payment mapping.
export const saveFinancePaymentMappingController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = financePaymentMappingSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid finance payment mapping",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const mapping = await saveFinancePaymentMapping(
      getTenantDB(req),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Finance payment mapping saved successfully",
      data: mapping
    });
  } catch (error) {
    if (error instanceof FinancePaymentMappingError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    next(error);
  }
};
