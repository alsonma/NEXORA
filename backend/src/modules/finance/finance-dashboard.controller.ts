
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import { getFinanceDashboard } from "./finance-dashboard.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

export const getFinanceDashboardController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const dashboard = await getFinanceDashboard(getTenantDB(req));

    return res.status(200).json({
      success: true,
      message: "Finance dashboard retrieved successfully",
      data: dashboard
    });
  } catch (error) {
    next(error);
  }
};
