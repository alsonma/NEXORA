
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import { updateFinanceSettingsSchema } from "./finance-settings.validation.js";
import {
  getFinanceSettings,
  updateFinanceSettings
} from "./finance-settings.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

export const getFinanceSettingsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const settings = await getFinanceSettings(getTenantDB(req));

    return res.status(200).json({
      success: true,
      message: "Finance settings retrieved successfully",
      data: settings
    });
  } catch (error) {
    next(error);
  }
};

export const updateFinanceSettingsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateFinanceSettingsSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid finance settings",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const settings = await updateFinanceSettings(
      getTenantDB(req),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Finance settings updated successfully",
      data: settings
    });
  } catch (error) {
    next(error);
  }
};
