
import type {
  Prisma,
  PrismaClient
} from "../../generated/tenant-prisma/client.js";

import {
  createAndPostFinanceJournalInTransaction,
  FinanceJournalError
} from "../finance/finance-journal.service.js";

import type {
  CreateFinanceJournalInput
} from "../finance/finance-journal.validation.js";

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

type PayrollTransaction = Prisma.TransactionClient;

const roundMoney = (amount: number): number => {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new PayrollRunError("Invalid payroll amount");
  }

  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

const sumPayrollItems = (
  items: {
    basicSalary: unknown;
    hra: unknown;
    transportAllowance: unknown;
    otherAllowances: unknown;
    pf: unknown;
    professionalTax: unknown;
    otherDeductions: unknown;
    netSalary: unknown;
  }[]
) => {
  const totals = {
    basicSalary: 0,
    hra: 0,
    transportAllowance: 0,
    otherAllowances: 0,
    pf: 0,
    professionalTax: 0,
    otherDeductions: 0,
    netSalary: 0
  };

  for (const item of items) {
    totals.basicSalary += Number(item.basicSalary);
    totals.hra += Number(item.hra);
    totals.transportAllowance += Number(item.transportAllowance);
    totals.otherAllowances += Number(item.otherAllowances);
    totals.pf += Number(item.pf);
    totals.professionalTax += Number(item.professionalTax);
    totals.otherDeductions += Number(item.otherDeductions);
    totals.netSalary += Number(item.netSalary);
  }

  return {
    basicSalary: roundMoney(totals.basicSalary),
    hra: roundMoney(totals.hra),
    transportAllowance: roundMoney(totals.transportAllowance),
    otherAllowances: roundMoney(totals.otherAllowances),
    pf: roundMoney(totals.pf),
    professionalTax: roundMoney(totals.professionalTax),
    otherDeductions: roundMoney(totals.otherDeductions),
    netSalary: roundMoney(totals.netSalary)
  };
};

/**
 * Creates and posts the accounting journal for an approved payroll run.
 * Must be called inside the payroll transaction.
 */
const createPayrollJournal = async (
  tx: PayrollTransaction,
  run: {
    id: string;
    month: number;
    year: number;
  },
  userId: string
) => {
  const mapping = await tx.payrollAccountMapping.findUnique({
    where: {
      key: "DEFAULT"
    }
  });

  if (!mapping) {
    throw new PayrollRunError(
      "Payroll account mapping has not been configured. Configure it before approving payroll.",
      400
    );
  }

  const items = await tx.payrollItem.findMany({
    where: {
      payrollRunId: run.id
    },
    select: {
      basicSalary: true,
      hra: true,
      transportAllowance: true,
      otherAllowances: true,
      pf: true,
      professionalTax: true,
      otherDeductions: true,
      netSalary: true
    }
  });

  if (items.length === 0) {
    throw new PayrollRunError(
      "Cannot approve a payroll run without payroll items"
    );
  }

  const totals = sumPayrollItems(items);

  const salaryExpense = totals.basicSalary;

  const allowancesExpense = roundMoney(
    totals.hra +
    totals.transportAllowance +
    totals.otherAllowances
  );

  const totalDeductions = roundMoney(
    totals.pf +
    totals.professionalTax +
    totals.otherDeductions
  );

  const totalDebit = roundMoney(
    salaryExpense + allowancesExpense
  );

  const totalCredit = roundMoney(
    totals.netSalary + totalDeductions
  );

  if (totalDebit <= 0) {
    throw new PayrollRunError(
      "Payroll journal must have a positive debit amount"
    );
  }

  if (totalDebit !== totalCredit) {
    throw new PayrollRunError(
      `Payroll totals do not balance. Debit: ${totalDebit}, Credit: ${totalCredit}. Check the payroll calculations before approval.`,
      400
    );
  }

  // Use the last day of the payroll month as the journal date.
  const entryDate = new Date(
    Date.UTC(run.year, run.month, 0, 12, 0, 0)
  );

  // Find the fiscal year containing the payroll journal date.
  const fiscalYear = await tx.financeFiscalYear.findFirst({
    where: {
      startDate: {
        lte: entryDate
      },
      endDate: {
        gte: entryDate
      }
    },
    orderBy: {
      startDate: "desc"
    }
  });

  if (!fiscalYear) {
    throw new PayrollRunError(
      "No fiscal year covers the payroll period ending date",
      400
    );
  }

  if (fiscalYear.status !== "OPEN") {
    throw new PayrollRunError(
      `Fiscal year ${fiscalYear.name} is closed. Payroll cannot be approved with a journal in this fiscal year.`,
      400
    );
  }

  // Combine amounts when multiple payable mappings use the same account.
  const accountLines = new Map<
    string,
    {
      accountId: string;
      description: string;
      debit: number;
      credit: number;
    }
  >();

  const addLine = (
    accountId: string,
    description: string,
    debit: number,
    credit: number
  ) => {
    if (debit === 0 && credit === 0) {
      return;
    }

    const existing = accountLines.get(accountId);

    if (existing) {
      if (
        (existing.debit > 0 && credit > 0) ||
        (existing.credit > 0 && debit > 0)
      ) {
        throw new PayrollRunError(
          "Payroll account mapping creates conflicting debit and credit entries for the same account"
        );
      }

      existing.debit = roundMoney(existing.debit + debit);
      existing.credit = roundMoney(existing.credit + credit);
      return;
    }

    accountLines.set(accountId, {
      accountId,
      description,
      debit,
      credit
    });
  };

  // Debit expense accounts.
  addLine(
    mapping.salaryExpenseAccountId,
    "Basic Salary Expense",
    salaryExpense,
    0
  );

  addLine(
    mapping.allowancesExpenseAccountId,
    "Allowances Expense",
    allowancesExpense,
    0
  );

  // Credit liability accounts.
  addLine(
    mapping.salaryPayableAccountId,
    "Net Salary Payable",
    0,
    totals.netSalary
  );

  addLine(
    mapping.pfPayableAccountId,
    "PF Payable",
    0,
    totals.pf
  );

  addLine(
    mapping.professionalTaxPayableAccountId,
    "Professional Tax Payable",
    0,
    totals.professionalTax
  );

  addLine(
    mapping.otherDeductionsPayableAccountId,
    "Other Deductions Payable",
    0,
    totals.otherDeductions
  );

  const lines = [...accountLines.values()];

  const journalInput: CreateFinanceJournalInput = {
    entryDate,
    description: `Payroll journal for ${String(run.month).padStart(2, "0")}/${run.year}`,
    reference: `PAYROLL-${run.year}-${String(run.month).padStart(2, "0")}`,
    fiscalYearId: fiscalYear.id,
    lines
  };

  const journal = await createAndPostFinanceJournalInTransaction(
    tx,
    journalInput,
    userId
  );

  // Explicitly prevent a null journal from reaching the caller.
  if (!journal) {
    throw new PayrollRunError(
      "Finance journal could not be created or retrieved",
      500
    );
  }

  return journal;
};

export const getPayrollRuns = async (db: PrismaClient) => {
  return db.payrollRun.findMany({
    orderBy: [
      { year: "desc" },
      { month: "desc" },
      { createdAt: "desc" }
    ],
    include: {
      items: {
        orderBy: {
          employeeNumber: "asc"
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
          generatedAt: true
        }
      }
    }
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
      status: "active"
    },
    select: {
      id: true
    }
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
        status: "PROCESSED"
      }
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
          processedAt: true
        }
      },
      createdAt: true
    },
    orderBy: [
      { payrollRun: { year: "desc" } },
      { payrollRun: { month: "desc" } },
      { createdAt: "desc" }
    ]
  });
};

export const updatePayrollRunStatus = async (
  db: PrismaClient,
  runId: string,
  nextStatus: NextPayrollStatus,
  userId: string
) => {
  if (!runId.trim()) {
    throw new PayrollRunError("Payroll run ID is required");
  }

  if (!userId.trim()) {
    throw new PayrollRunError("Authenticated user ID is required", 401);
  }

  return db.$transaction(
    async tx => {
      // Lock this payroll run to prevent concurrent approvals.
      await tx.$queryRaw`
        SELECT id
        FROM "PayrollRun"
        WHERE id = ${runId}
        FOR UPDATE
      `;

      const run = await tx.payrollRun.findUnique({
        where: { id: runId },
        select: {
          id: true,
          month: true,
          year: true,
          status: true,
          financeJournalEntryId: true,
          items: {
            select: {
              id: true
            },
            take: 1
          }
        }
      });

      if (!run) {
        throw new PayrollRunError("Payroll run not found", 404);
      }

      const allowedTransitions: Record<string, NextPayrollStatus> = {
        DRAFT: "UNDER_REVIEW",
        UNDER_REVIEW: "APPROVED",
        APPROVED: "PROCESSED"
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

      let financeJournalEntryId = run.financeJournalEntryId;

      if (nextStatus === "APPROVED") {
        if (financeJournalEntryId) {
          throw new PayrollRunError(
            "A finance journal is already linked to this payroll run",
            409
          );
        }

        try {
          const journal = await createPayrollJournal(
            tx,
            {
              id: run.id,
              month: run.month,
              year: run.year
            },
            userId
          );

          // createPayrollJournal now guarantees a non-null result.
          financeJournalEntryId = journal.id;
        } catch (error) {
          if (error instanceof FinanceJournalError) {
            throw new PayrollRunError(
              error.message,
              error.statusCode
            );
          }

          throw error;
        }
      }

      if (
        nextStatus === "PROCESSED" &&
        !financeJournalEntryId
      ) {
        throw new PayrollRunError(
          "This payroll run has no posted finance journal. It cannot be processed.",
          409
        );
      }

      const updateData =
        nextStatus === "APPROVED"
          ? {
              status: "APPROVED" as const,
              approvedAt: new Date(),
              financeJournalEntryId
            }
          : nextStatus === "PROCESSED"
            ? {
                status: "PROCESSED" as const,
                processedAt: new Date()
              }
            : {
                status: "UNDER_REVIEW" as const
              };

      const updated = await tx.payrollRun.updateMany({
        where: {
          id: runId,
          status: run.status
        },
        data: updateData
      });

      if (updated.count !== 1) {
        throw new PayrollRunError(
          "Payroll run was changed by another request. Please reload it.",
          409
        );
      }

      return tx.payrollRun.findUnique({
        where: { id: runId },
        select: {
          id: true,
          month: true,
          year: true,
          status: true,
          employeeCount: true,
          totalGrossSalary: true,
          totalDeductions: true,
          totalNetSalary: true,
          financeJournalEntryId: true,
          generatedAt: true,
          approvedAt: true,
          processedAt: true,
          createdAt: true,
          updatedAt: true
        }
      });
    },
    {
      isolationLevel: "Serializable"
    }
  );
};

// MARK INDIVIDUAL PAYROLL ITEM AS PAID
export const markPayrollItemAsPaid = async (
  db: PrismaClient,
  payrollItemId: string
) => {
  if (!payrollItemId.trim()) {
    throw new PayrollRunError("Payroll item ID is required", 400);
  }

  return db.$transaction(async tx => {
    const item = await tx.payrollItem.findUnique({
      where: { id: payrollItemId },
      select: {
        id: true,
        paymentStatus: true,
        payrollRun: {
          select: {
            status: true
          }
        }
      }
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
        paymentStatus: "PENDING"
      },
      data: {
        paymentStatus: "PAID",
        paidAt
      }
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
            status: true
          }
        }
      }
    });
  });
};
