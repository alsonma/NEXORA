
import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

import type {
  CreateEmployeeInput,
  UpdateEmployeeInput
} from "./employee.validation.js";

// GENERATE EMPLOYEE NUMBER
const generateEmployeeNumber = async (
  connection: PrismaClient
): Promise<string> => {
  const result = await connection.employeeSequence.upsert({
    where: {
      name: "employee"
    },
    create: {
      name: "employee",
      sequence: 1
    },
    update: {
      sequence: {
        increment: 1
      }
    }
  });

  return `NEX-EMP-${String(result.sequence).padStart(4, "0")}`;
};

// CREATE EMPLOYEE
export const createEmployee = async (
  connection: PrismaClient,
  data: CreateEmployeeInput
) => {
  const existingEmployee = await connection.employee.findUnique({
    where: {
      email: data.email
    }
  });

  if (existingEmployee) {
    throw new Error("Employee email already exists");
  }

  const employeeNumber = await generateEmployeeNumber(connection);

  const {
    departmentId,
    designationId,
    branchId,
    ...employeeData
  } = data;

  return connection.employee.create({
    data: {
      ...employeeData,

      employeeNumber,

      department: {
        connect: {
          id: departmentId
        }
      },

      designation: {
        connect: {
          id: designationId
        }
      },

      ...(branchId
        ? {
            branch: {
              connect: {
                id: branchId
              }
            }
          }
        : {})
    } as any
  });
};

// GET ALL EMPLOYEES
export const getAllEmployees = async (
  connection: PrismaClient,
  options: {
    page?: number;
    limit?: number;
    search?: string;
    departmentId?: string;
    branchId?: string;
    employmentStatus?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {}
) => {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(100, Math.max(1, options.limit || 10));
  const skip = (page - 1) * limit;

  const where: any = {
    status: "active"
  };

  if (options.search?.trim()) {
    const search = options.search.trim();

    where.OR = [
      {
        firstName: {
          contains: search,
          mode: "insensitive"
        }
      },
      {
        lastName: {
          contains: search,
          mode: "insensitive"
        }
      },
      {
        email: {
          contains: search,
          mode: "insensitive"
        }
      },
      {
        employeeNumber: {
          contains: search,
          mode: "insensitive"
        }
      }
    ];
  }

  if (options.departmentId) {
    where.departmentId = options.departmentId;
  }

  if (options.branchId) {
    where.branchId = options.branchId;
  }

  const allowedStatuses = [
    "probation",
    "permanent",
    "contract",
    "intern"
  ];

  if (options.employmentStatus) {
    if (!allowedStatuses.includes(options.employmentStatus)) {
      throw new Error("Invalid employment status");
    }

    where.employmentStatus = options.employmentStatus;
  }

  const allowedSortFields = [
    "firstName",
    "lastName",
    "employeeNumber",
    "dateOfJoining",
    "createdAt"
  ];

  const sortBy = allowedSortFields.includes(options.sortBy || "")
    ? options.sortBy!
    : "createdAt";

  const sortOrder = options.sortOrder === "asc" ? "asc" : "desc";

  const [employees, totalEmployees] = await Promise.all([
    connection.employee.findMany({
      where,
      orderBy: {
        [sortBy]: sortOrder
      } as any,
      skip,
      take: limit
    }),

    connection.employee.count({
      where
    })
  ]);

  const totalPages = Math.ceil(totalEmployees / limit);

  return {
    employees,
    pagination: {
      currentPage: page,
      limit,
      totalEmployees,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    }
  };
};

// GET EMPLOYEE BY ID
export const getEmployeeById = async (
  connection: PrismaClient,
  id: string
) => {
  const employee = await connection.employee.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!employee) {
    throw new Error("Employee not found");
  }

  return employee;
};

// GET LOGGED-IN EMPLOYEE PROFILE
export const getMyEmployeeProfile = async (
  connection: PrismaClient,
  userId: string
) => {
  const employee = await connection.employee.findFirst({
    where: {
      userId,
      status: "active"
    }
  });

  if (!employee) {
    throw new Error("Employee profile not found");
  }

  const [
    department,
    designation,
    branch
  ] = await Promise.all([
    connection.department.findUnique({
      where: {
        id: employee.departmentId
      },
      select: {
        id: true,
        name: true
      }
    }),

    connection.designation.findUnique({
      where: {
        id: employee.designationId
      },
      select: {
        id: true,
        name: true
      }
    }),

    employee.branchId
      ? connection.branch.findUnique({
          where: {
            id: employee.branchId
          },
          select: {
            id: true,
            name: true
          }
        })
      : Promise.resolve(null)
  ]);

  return {
    ...employee,
    department,
    designation,
    branch
  };
};

// UPDATE EMPLOYEE
export const updateEmployee = async (
  connection: PrismaClient,
  id: string,
  data: UpdateEmployeeInput
) => {
  const currentEmployee = await connection.employee.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!currentEmployee) {
    throw new Error("Employee not found");
  }

  if (data.email) {
    const existingEmployee = await connection.employee.findFirst({
      where: {
        email: data.email,
        id: {
          not: id
        }
      }
    });

    if (existingEmployee) {
      throw new Error("Employee email already exists");
    }
  }

  const {
    departmentId,
    designationId,
    branchId,
    ...employeeData
  } = data;

  return connection.employee.update({
    where: {
      id
    },

    data: {
      ...employeeData,

      ...(departmentId !== undefined
        ? {
            department: {
              connect: {
                id: departmentId
              }
            }
          }
        : {}),

      ...(designationId !== undefined
        ? {
            designation: {
              connect: {
                id: designationId
              }
            }
          }
        : {}),

      ...(branchId !== undefined
        ? branchId
          ? {
              branch: {
                connect: {
                  id: branchId
                }
              }
            }
          : {
              branch: {
                disconnect: true
              }
            }
        : {})
    } as any
  });
};

// DEACTIVATE EMPLOYEE
export const deactivateEmployee = async (
  connection: PrismaClient,
  id: string
) => {
  const existingEmployee = await connection.employee.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!existingEmployee) {
    throw new Error("Employee not found or already inactive");
  }

  return connection.employee.update({
    where: {
      id
    },
    data: {
      status: "inactive"
    }
  });
};

// UPDATE MY EMPLOYEE PROFILE
export const updateMyEmployeeProfile = async (
  connection: PrismaClient,
  userId: string,
  data: {
    phone: string;
  }
) => {
  const employee = await connection.employee.findFirst({
    where: {
      userId,
      status: "active"
    }
  });

  if (!employee) {
    throw new Error("Employee profile not found");
  }

  return connection.employee.update({
    where: {
      id: employee.id
    },
    data: {
      phone: data.phone
    }
  });
};

// EMPLOYEE DASHBOARD SUMMARY
export const getEmployeeDashboardSummary = async (
  connection: PrismaClient
) => {
  const [
    totalEmployees,
    employmentStatusCounts,
    departmentCounts,
    branchCounts
  ] = await Promise.all([
    connection.employee.count({
      where: {
        status: "active"
      }
    }),

    connection.employee.groupBy({
      by: ["employmentStatus"],
      where: {
        status: "active"
      },
      _count: {
        id: true
      },
      orderBy: {
        employmentStatus: "asc"
      }
    }),

    connection.employee.groupBy({
      by: ["departmentId"],
      where: {
        status: "active"
      },
      _count: {
        id: true
      }
    }),

    connection.employee.groupBy({
      by: ["branchId"],
      where: {
        status: "active"
      },
      _count: {
        id: true
      }
    })
  ]);

  return {
    totalEmployees,

    employmentStatusCounts: employmentStatusCounts.map((item) => ({
      employmentStatus: item.employmentStatus,
      count: item._count.id
    })),

    departmentWise: departmentCounts.map((item) => ({
      departmentId: item.departmentId,
      employeeCount: item._count.id
    })),

    branchWise: branchCounts.map((item) => ({
      branchId: item.branchId,
      employeeCount: item._count.id
    }))
  };
};
