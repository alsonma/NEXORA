
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  getPayrollAccountMapping,
  savePayrollAccountMapping,
  PayrollAccountMappingError,
} from "./payroll-account-mapping.service.js";

import {
  payrollAccountMappingSchema,
} from "./payroll-account-mapping.validation.js";

interface TenantRequest extends Request {
  tenantDB?: PrismaClient;
}

function getTenantDB(req: TenantRequest): PrismaClient {
  if (!req.tenantDB) {
    throw new PayrollAccountMappingError(
      "Tenant database connection not found",
      500
    );
  }

  return req.tenantDB;
}

export async function getPayrollAccountMappingController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const tenantDB = getTenantDB(req as TenantRequest);

    const mapping = await getPayrollAccountMapping(tenantDB);

    return res.status(200).json({
      success: true,
      message: "Payroll account mapping retrieved successfully",
      data: mapping,
    });
  } catch (error) {
    return next(error);
  }
}

export async function savePayrollAccountMappingController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const tenantDB = getTenantDB(req as TenantRequest);

    const validation = payrollAccountMappingSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid payroll account mapping",
        errors: validation.error.flatten(),
      });
    }

    const mapping = await savePayrollAccountMapping(
      tenantDB,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Payroll account mapping saved successfully",
      data: mapping,
    });
  } catch (error) {
    return next(error);
  }
}
