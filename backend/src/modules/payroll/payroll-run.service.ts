
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

export class PayrollRunError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "PayrollRunError";
    this.statusCode = statusCode;
  }
}

type NextPayrollStatus =
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PROCESSED";

export const getPayrollRuns = async (db: PrismaClient) => {
  return db.payrollRun.findMany({
    orderBy: [
      { year: "desc" },
      { month: "desc" },
      { createdAt: "desc" },
    ],
    include: {
      items: {
        orderBy: {
          employeeNumber: "asc",
        },
        select: {
          id: true,
          employeeId: true,
          employeeNumber: true,
          employeeName: true,
          departmentName: true,
          designationName: true,
          workingDays: true,
          presentDays: true,
          halfDays: true,
          absentDays: true,
          payableDays: true,
          basicSalary: true,
          hra: true,
          transportAllowance: true,
          otherAllowances: true,
          grossSalary: true,
          pf: true,
          professionalTax: true,
          otherDeductions: true,
          totalDeductions: true,
          netSalary: true,
          paymentStatus: true,
          paidAt: true,
          payslipNumber: true,
          generatedAt: true,
        },
      },
    },
  });
};

export const getMyPayslips = async (
  db: PrismaClient,
  userId: string
) => {
  if (!userId.trim()) {
    throw new PayrollRunError("User ID is required", 400);
  }

  const employee = await db.employee.findFirst({
    where: {
      userId,
      status: "active",
    },
    select: {
      id: true,
    },
  });

  if (!employee) {
    throw new PayrollRunError(
      "No active employee profile found for this user",
      404
    );
  }

  return db.payrollItem.findMany({
    where: {
      employeeId: employee.id,
      payrollRun: {
        status: "PROCESSED",
      },
    },
    select: {
      id: true,
      employeeNumber: true,
      employeeName: true,
      departmentName: true,
      designationName: true,
      workingDays: true,
      presentDays: true,
      halfDays: true,
      absentDays: true,
      payableDays: true,
      basicSalary: true,
      hra: true,
      transportAllowance: true,
      otherAllowances: true,
      grossSalary: true,
      pf: true,
      professionalTax: true,
      otherDeductions: true,
      totalDeductions: true,
      netSalary: true,
      paymentStatus: true,
      paidAt: true,
      payslipNumber: true,
      generatedAt: true,
      payrollRun: {
        select: {
          id: true,
          month: true,
          year: true,
          status: true,
          processedAt: true,
        },
      },
      createdAt: true,
    },
    orderBy: [
      { payrollRun: { year: "desc" } },
      { payrollRun: { month: "desc" } },
      { createdAt: "desc" },
    ],
  });
};

export const updatePayrollRunStatus = async (
  db: PrismaClient,
  runId: string,
  nextStatus: NextPayrollStatus
) => {
  if (!runId.trim()) {
    throw new PayrollRunError("Payroll run ID is required");
  }

  return db.$transaction(async (tx) => {
    const run = await tx.payrollRun.findUnique({
      where: { id: runId },
      select: {
        id: true,
        status: true,
        items: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!run) {
      throw new PayrollRunError("Payroll run not found", 404);
    }

    const allowedTransitions: Record<string, NextPayrollStatus> = {
      DRAFT: "UNDER_REVIEW",
      UNDER_REVIEW: "APPROVED",
      APPROVED: "PROCESSED",
    };

    const expectedNextStatus = allowedTransitions[run.status];

    if (!expectedNextStatus) {
      throw new PayrollRunError(
        "This payroll run has already been processed",
        409
      );
    }

    if (expectedNextStatus !== nextStatus) {
      throw new PayrollRunError(
        `Invalid payroll transition. ${run.status} can only move to ${expectedNextStatus}`,
        409
      );
    }

    if (nextStatus === "UNDER_REVIEW" && run.items.length === 0) {
      throw new PayrollRunError(
        "Cannot review a payroll run without payroll items",
        400
      );
    }

    const updateData =
      nextStatus === "APPROVED"
        ? {
            status: "APPROVED" as const,
            approvedAt: new Date(),
          }
        : nextStatus === "PROCESSED"
          ? {
              status: "PROCESSED" as const,
              processedAt: new Date(),
            }
          : {
              status: "UNDER_REVIEW" as const,
            };

    return tx.payrollRun.update({
      where: { id: runId },
      data: updateData,
      select: {
        id: true,
        month: true,
        year: true,
        status: true,
        employeeCount: true,
        totalGrossSalary: true,
        totalDeductions: true,
        totalNetSalary: true,
        generatedAt: true,
        approvedAt: true,
        processedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });
};

// MARK INDIVIDUAL PAYROLL ITEM AS PAID
export const markPayrollItemAsPaid = async (
  db: PrismaClient,
  payrollItemId: string
) => {
  if (!payrollItemId.trim()) {
    throw new PayrollRunError("Payroll item ID is required", 400);
  }

  return db.$transaction(async (tx) => {
    const item = await tx.payrollItem.findUnique({
      where: { id: payrollItemId },
      select: {
        id: true,
        paymentStatus: true,
        payrollRun: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!item) {
      throw new PayrollRunError("Payroll item not found", 404);
    }

    if (item.payrollRun.status !== "PROCESSED") {
      throw new PayrollRunError(
        "Only processed payroll items can be marked as paid",
        409
      );
    }

    if (item.paymentStatus === "PAID") {
      throw new PayrollRunError(
        "This payroll item has already been paid",
        409
      );
    }

    const paidAt = new Date();

    const result = await tx.payrollItem.updateMany({
      where: {
        id: payrollItemId,
        paymentStatus: "PENDING",
      },
      data: {
        paymentStatus: "PAID",
        paidAt,
      },
    });

    if (result.count === 0) {
      throw new PayrollRunError(
        "This payroll item has already been paid or updated",
        409
      );
    }

    return tx.payrollItem.findUnique({
      where: { id: payrollItemId },
      select: {
        id: true,
        employeeId: true,
        employeeNumber: true,
        employeeName: true,
        netSalary: true,
        paymentStatus: true,
        paidAt: true,
        payslipNumber: true,
        payrollRun: {
          select: {
            id: true,
            month: true,
            year: true,
            status: true,
          },
        },
      },
    });
  });
};
