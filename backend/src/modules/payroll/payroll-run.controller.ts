
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  getPayrollRuns,
  getMyPayslips,
  updatePayrollRunStatus,
} from "./payroll-run.service.js";

import {
  updatePayrollRunStatusSchema,
} from "./payroll-run.validation.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
  user: {
    userId: string;
  };
};

const getRunId = (req: Request): string => {
  const value = req.params.runId;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};

export const getPayrollRunsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const db = (req as TenantRequest).tenantDB;

    const result = await getPayrollRuns(db);

    return res.status(200).json({
      success: true,
      message: "Payroll runs retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyPayslipsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authenticatedReq = req as TenantRequest;

    const result = await getMyPayslips(
      authenticatedReq.tenantDB,
      authenticatedReq.user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Your payslips retrieved successfully",
      count: result.length,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};


export const updatePayrollRunStatusController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authenticatedReq = req as TenantRequest;
    const db = authenticatedReq.tenantDB;
    const runId = getRunId(req);

    const input = updatePayrollRunStatusSchema.parse(req.body);

    const result = await updatePayrollRunStatus(
      db,
      runId,
      input.status,
      authenticatedReq.user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Payroll status updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

