
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  disbursePayrollItem,
} from "./payroll-disbursement.service.js";

import {
  payrollDisbursementSchema,
} from "./payroll-disbursement.validation.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
  user: {
    userId: string;
  };
};

export const disbursePayrollItemController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authenticatedReq = req as TenantRequest;

    const input = payrollDisbursementSchema.parse(req.body);

    const result = await disbursePayrollItem(
      authenticatedReq.tenantDB,
      input,
      authenticatedReq.user.userId
    );

    return res.status(201).json({
      success: true,
      message: "Payroll disbursement completed successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
