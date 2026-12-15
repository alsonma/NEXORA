
import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

import type {
  CreateDesignationInput,
  UpdateDesignationInput
} from "./designation.validation.js";

// VALIDATE DEPARTMENT
const validateDepartment = async (
  connection: PrismaClient,
  departmentId?: string | null
) => {
  if (!departmentId) return;

  const department = await connection.department.findFirst({
    where: {
      id: departmentId,
      status: "active"
    },
    select: {
      id: true
    }
  });

  if (!department) {
    throw new Error("Department not found or inactive");
  }
};

// CREATE DESIGNATION
export const createDesignation = async (
  connection: PrismaClient,
  data: CreateDesignationInput
) => {
  const code = data.code.toUpperCase();

  const existingDesignation =
    await connection.designation.findUnique({
      where: { code }
    });

  if (existingDesignation) {
    throw new Error("Designation code already exists");
  }

  await validateDepartment(connection, data.departmentId);

  return connection.designation.create({
    data: {
      name: data.name,
      code,
      departmentId: data.departmentId || null,
      level: data.level,
      description: data.description
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  });
};

// GET ALL DESIGNATIONS
export const getAllDesignations = async (
  connection: PrismaClient
) => {
  return connection.designation.findMany({
    where: {
      status: "active"
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    },
    orderBy: [
      { level: "desc" },
      { name: "asc" }
    ]
  });
};

// GET DESIGNATION BY ID
export const getDesignationById = async (
  connection: PrismaClient,
  id: string
) => {
  const designation = await connection.designation.findFirst({
    where: {
      id,
      status: "active"
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  });

  if (!designation) {
    throw new Error("Designation not found");
  }

  return designation;
};

// UPDATE DESIGNATION
export const updateDesignation = async (
  connection: PrismaClient,
  id: string,
  data: UpdateDesignationInput
) => {
  const currentDesignation =
    await connection.designation.findFirst({
      where: {
        id,
        status: "active"
      }
    });

  if (!currentDesignation) {
    throw new Error("Designation not found");
  }

  if (data.code) {
    const code = data.code.toUpperCase();

    const existingDesignation =
      await connection.designation.findUnique({
        where: { code }
      });

    if (
      existingDesignation &&
      existingDesignation.id !== id
    ) {
      throw new Error("Designation code already exists");
    }
  }

  if (data.departmentId !== undefined) {
    await validateDepartment(
      connection,
      data.departmentId
    );
  }

  return connection.designation.update({
    where: { id },
    data: {
      ...(data.name !== undefined && {
        name: data.name
      }),
      ...(data.code !== undefined && {
        code: data.code.toUpperCase()
      }),
      ...(data.departmentId !== undefined && {
        departmentId: data.departmentId || null
      }),
      ...(data.level !== undefined && {
        level: data.level
      }),
      ...(data.description !== undefined && {
        description: data.description
      })
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
          code: true
        }
      }
    }
  });
};

// DEACTIVATE DESIGNATION
export const deactivateDesignation = async (
  connection: PrismaClient,
  id: string
) => {
  const designation = await connection.designation.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!designation) {
    throw new Error(
      "Designation not found or already inactive"
    );
  }

  return connection.designation.update({
    where: { id },
    data: {
      status: "inactive"
    }
  });
};
