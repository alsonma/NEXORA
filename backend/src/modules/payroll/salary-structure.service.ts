
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  CreateSalaryStructureInput,
  UpdateSalaryStructureInput,
  SalaryStructureListQuery,
} from "./salary-structure.validation.js";

export class SalaryStructureError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "SalaryStructureError";
    this.statusCode = statusCode;
  }
}

const employeeSelect = {
  id: true,
  employeeNumber: true,
  firstName: true,
  lastName: true,
  email: true,
  departmentId: true,
  designationId: true,
  branchId: true,
};

export const getSalaryStructures = async (
  db: PrismaClient,
  options: SalaryStructureListQuery
) => {
  const page = options.page;
  const limit = options.limit;
  const skip = (page - 1) * limit;

  const where: any = {};

  if (options.search) {
    where.employee = {
      is: {
        OR: [
          {
            firstName: {
              contains: options.search,
              mode: "insensitive",
            },
          },
          {
            lastName: {
              contains: options.search,
              mode: "insensitive",
            },
          },
          {
            employeeNumber: {
              contains: options.search,
              mode: "insensitive",
            },
          },
          {
            email: {
              contains: options.search,
              mode: "insensitive",
            },
          },
        ],
      },
    };
  }

  const [salaryStructures, total] = await Promise.all([
    db.payrollSalaryStructure.findMany({
      where,
      include: {
        employee: {
          select: employeeSelect,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    db.payrollSalaryStructure.count({ where }),
  ]);

  return {
    data: salaryStructures,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getSalaryStructureByEmployee = async (
  db: PrismaClient,
  employeeId: string
) => {
  const salaryStructure = await db.payrollSalaryStructure.findUnique({
    where: {
      employeeId,
    },
    include: {
      employee: {
        select: employeeSelect,
      },
    },
  });

  if (!salaryStructure) {
    throw new SalaryStructureError(
      "Salary structure not found for this employee",
      404
    );
  }

  return salaryStructure;
};

export const createSalaryStructure = async (
  db: PrismaClient,
  data: CreateSalaryStructureInput
) => {
  const employee = await db.employee.findFirst({
    where: {
      id: data.employeeId,
      status: "active",
    },
    select: {
      id: true,
    },
  });

  if (!employee) {
    throw new SalaryStructureError(
      "Active employee not found",
      404
    );
  }

  const existingStructure =
    await db.payrollSalaryStructure.findUnique({
      where: {
        employeeId: data.employeeId,
      },
      select: {
        id: true,
      },
    });

  if (existingStructure) {
    throw new SalaryStructureError(
      "A salary structure already exists for this employee",
      409
    );
  }

  try {
    return await db.payrollSalaryStructure.create({
      data: {
        employeeId: data.employeeId,
        basicSalary: data.basicSalary,
        hra: data.hra,
        transportAllowance: data.transportAllowance,
        otherAllowances: data.otherAllowances,
        pf: data.pf,
        professionalTax: data.professionalTax,
        otherDeductions: data.otherDeductions,
        currency: data.currency,
        ...(data.effectiveFrom && {
          effectiveFrom: data.effectiveFrom,
        }),
      },
      include: {
        employee: {
          select: employeeSelect,
        },
      },
    });
  } catch (error: any) {
    if (error?.code === "P2002") {
      throw new SalaryStructureError(
        "A salary structure already exists for this employee",
        409
      );
    }

    throw error;
  }
};

export const updateSalaryStructure = async (
  db: PrismaClient,
  employeeId: string,
  data: UpdateSalaryStructureInput
) => {
  const existingStructure =
    await db.payrollSalaryStructure.findUnique({
      where: {
        employeeId,
      },
      select: {
        id: true,
      },
    });

  if (!existingStructure) {
    throw new SalaryStructureError(
      "Salary structure not found for this employee",
      404
    );
  }

  return db.payrollSalaryStructure.update({
    where: {
      employeeId,
    },
    data,
    include: {
      employee: {
        select: employeeSelect,
      },
    },
  });
};

export const deleteSalaryStructure = async (
  db: PrismaClient,
  employeeId: string
) => {
  const existingStructure =
    await db.payrollSalaryStructure.findUnique({
      where: {
        employeeId,
      },
      select: {
        id: true,
      },
    });

  if (!existingStructure) {
    throw new SalaryStructureError(
      "Salary structure not found for this employee",
      404
    );
  }

  await db.payrollSalaryStructure.delete({
    where: {
      employeeId,
    },
  });

  return {
    employeeId,
  };
};
