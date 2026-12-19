
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import { getFinanceTrialBalance } from "./finance-trial-balance.service.js";
import { financeTrialBalanceSchema } from "./finance-trial-balance.validation.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

export const getFinanceTrialBalanceController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = financeTrialBalanceSchema.safeParse(
      req.query
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid Trial Balance date",
        errors: validation.error.flatten()
      });
    }

    const report = await getFinanceTrialBalance(
      getTenantDB(req),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Trial Balance retrieved successfully",
      data: report
    });
  } catch (error) {
    next(error);
  }
};

