
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import { generatePayroll } from "./payroll-generation.service.js";
import { generatePayrollSchema } from "./payroll-generation.validation.js";
import { markPayrollItemAsPaid } from "./payroll-run.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

export const generatePayrollController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const db = (req as TenantRequest).tenantDB;

    const input = generatePayrollSchema.parse(req.body);

    const result = await generatePayroll(db, input);

    return res.status(201).json({
      success: true,
      message: "Payroll generated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const markPayrollItemAsPaidController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const db = (req as TenantRequest).tenantDB;
    const itemId = req.params.itemId;

    if (typeof itemId !== "string") {
      throw new Error("Invalid payroll item ID");
    }

    const result = await markPayrollItemAsPaid(db, itemId);

    return res.status(200).json({
      success: true,
      message: "Payroll item marked as paid successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
