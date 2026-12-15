
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

export class PayrollGenerationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "PayrollGenerationError";
    this.statusCode = statusCode;
  }
}

type GeneratePayrollInput = {
  month: number;
  year: number;
  generatedBy?: string;
};

const roundMoney = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const getMonthDateRange = (month: number, year: number) => {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new PayrollGenerationError("Month must be between 1 and 12");
  }

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new PayrollGenerationError("Invalid payroll year");
  }

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(
    lastDay
  ).padStart(2, "0")}`;

  return { startDate, endDate, lastDay };
};

export const generatePayroll = async (
  db: PrismaClient,
  input: GeneratePayrollInput
) => {
  const { month, year, generatedBy } = input;

  const { startDate, endDate } = getMonthDateRange(month, year);

  return db.$transaction(
    async (tx) => {
      // Prevent generating payroll twice for the same month.
      const existingRun = await tx.payrollRun.findUnique({
        where: {
          month_year: {
            month,
            year,
          },
        },
      });

      if (existingRun) {
        throw new PayrollGenerationError(
          `Payroll has already been generated for ${month}/${year}`,
          409
        );
      }

      // Fetch active employees and their salary structures.
      const employees = await tx.employee.findMany({
        where: {
          status: "active",
        },
        include: {
          salaryStructure: true,
        },
      });

      if (employees.length === 0) {
        throw new PayrollGenerationError(
          "No active employees found",
          404
        );
      }

      const missingSalary = employees.filter(
        (employee) => !employee.salaryStructure
      );

      if (missingSalary.length > 0) {
        const employeeNumbers = missingSalary
          .map((employee) => employee.employeeNumber)
          .join(", ");

        throw new PayrollGenerationError(
          `Salary structures are missing for: ${employeeNumbers}`,
          400
        );
      }

      // Do not generate payroll before a salary structure becomes effective.

      const salaryNotEffective = employees.filter((employee) => {
        const effectiveFrom = new Date(employee.salaryStructure!.effectiveFrom);

        // Compare calendar dates instead of timestamps.
        const effectiveDate = effectiveFrom.toISOString().slice(0, 10);

        return effectiveDate > endDate;
      });

      if (salaryNotEffective.length > 0) {
        const employeeDetails = salaryNotEffective
          .map((employee) => {
            const effectiveDate = new Date(
              employee.salaryStructure!.effectiveFrom
            )
              .toISOString()
              .slice(0, 10);

            return `${employee.employeeNumber} (Effective from: ${effectiveDate})`;
          })
          .join(", ");

        throw new PayrollGenerationError(
          `Salary structures are not effective for the selected month: ${employeeDetails}`,
          400
        );
      }


      if (salaryNotEffective.length > 0) {
        const employeeNumbers = salaryNotEffective
          .map((employee) => employee.employeeNumber)
          .join(", ");

        throw new PayrollGenerationError(
          `Salary structures are not effective for the selected month: ${employeeNumbers}`,
          400
        );
      }

      const employeeIds = employees.map((employee) => employee.id);

      // Retrieve attendance for the selected month.
      const attendanceRecords = await tx.attendance.findMany({
        where: {
          employeeId: {
            in: employeeIds,
          },
          dateKey: {
            gte: startDate,
            lte: endDate,
          },
        },
        select: {
          employeeId: true,
          status: true,
        },
      });

      // Group attendance records by employee.
      const attendanceByEmployee = new Map<
        string,
        {
          workingDays: number;
          presentDays: number;
          halfDays: number;
          absentDays: number;
          payableDays: number;
        }
      >();

      for (const employeeId of employeeIds) {
        attendanceByEmployee.set(employeeId, {
          workingDays: 0,
          presentDays: 0,
          halfDays: 0,
          absentDays: 0,
          payableDays: 0,
        });
      }

      for (const record of attendanceRecords) {
        const stats = attendanceByEmployee.get(record.employeeId);

        if (!stats) continue;

        stats.workingDays += 1;

        switch (record.status) {
          case "PRESENT":
          case "LATE":
            stats.presentDays += 1;
            stats.payableDays += 1;
            break;

          case "HALF_DAY":
            stats.halfDays += 1;
            stats.payableDays += 0.5;
            break;

          case "ABSENT":
            stats.absentDays += 1;
            break;
        }
      }

      // Employee stores departmentId and designationId as scalar IDs.
      // Fetch their names separately for the payroll snapshots.
      const departmentIds = [
        ...new Set(
          employees
            .map((employee) => employee.departmentId)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      const designationIds = [
        ...new Set(
          employees
            .map((employee) => employee.designationId)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      const [departments, designations] = await Promise.all([
        tx.department.findMany({
          where: { id: { in: departmentIds } },
          select: { id: true, name: true },
        }),
        tx.designation.findMany({
          where: { id: { in: designationIds } },
          select: { id: true, name: true },
        }),
      ]);

      const departmentNames = new Map(
        departments.map((department) => [
          department.id,
          department.name,
        ])
      );

      const designationNames = new Map(
        designations.map((designation) => [
          designation.id,
          designation.name,
        ])
      );

      let totalGrossSalary = 0;
      let totalDeductions = 0;
      let totalNetSalary = 0;

      const payrollItems = employees.map((employee) => {
        const salary = employee.salaryStructure!;

        const stats = attendanceByEmployee.get(employee.id)!;

        const {
          workingDays,
          presentDays,
          halfDays,
          absentDays,
          payableDays,
        } = stats;

        if (workingDays === 0) {
          throw new PayrollGenerationError(
            `No attendance records found for ${employee.employeeNumber} in ${month}/${year}. Make sure attendance has been generated for the month.`,
            400
          );
        }

        const payableRatio = payableDays / workingDays;

        const basicSalary = roundMoney(
          Number(salary.basicSalary) * payableRatio
        );

        const hra = roundMoney(
          Number(salary.hra) * payableRatio
        );

        const transportAllowance = roundMoney(
          Number(salary.transportAllowance) * payableRatio
        );

        const otherAllowances = roundMoney(
          Number(salary.otherAllowances) * payableRatio
        );

        const grossSalary = roundMoney(
          basicSalary +
          hra +
          transportAllowance +
          otherAllowances
        );

        const pf = roundMoney(
          Number(salary.pf) * payableRatio
        );

        const professionalTax = roundMoney(
          Number(salary.professionalTax) * payableRatio
        );

        const otherDeductions = roundMoney(
          Number(salary.otherDeductions) * payableRatio
        );

        const employeeDeductions = roundMoney(
          pf + professionalTax + otherDeductions
        );

        const netSalary = roundMoney(
          grossSalary - employeeDeductions
        );

        totalGrossSalary += grossSalary;
        totalDeductions += employeeDeductions;
        totalNetSalary += netSalary;

        return {
          employeeId: employee.id,
          employeeNumber: employee.employeeNumber,
          employeeName: `${employee.firstName} ${employee.lastName}`.trim(),

          departmentName: employee.departmentId
            ? departmentNames.get(employee.departmentId) ?? "Unassigned"
            : "Unassigned",

          designationName: employee.designationId
            ? designationNames.get(employee.designationId) ?? "Unassigned"
            : "Unassigned",

          workingDays,
          presentDays,
          halfDays,
          absentDays,
          payableDays,

          basicSalary,
          hra,
          transportAllowance,
          otherAllowances,
          grossSalary,

          pf,
          professionalTax,
          otherDeductions,
          totalDeductions: employeeDeductions,

          netSalary,
        };
      });

      // Create the payroll run and all its employee items atomically.
      const payrollRun = await tx.payrollRun.create({
        data: {
          month,
          year,
          employeeCount: payrollItems.length,
          totalGrossSalary: roundMoney(totalGrossSalary),
          totalDeductions: roundMoney(totalDeductions),
          totalNetSalary: roundMoney(totalNetSalary),
          ...(generatedBy ? { generatedBy } : {}),
          items: {
            create: payrollItems,
          },
        },
        include: {
          items: true,
        },
      });

      return payrollRun;
    },
    {
      maxWait: 10000,
      timeout: 30000,
    }
  );
};
