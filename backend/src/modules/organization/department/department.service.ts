
import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

import type {
  CreateDepartmentInput,
  UpdateDepartmentInput
} from "./department.validation.js";

// CREATE
export const createDepartment = async (
  connection: PrismaClient,
  data: CreateDepartmentInput
) => {
  const code = data.code.toUpperCase();

  const existingDepartment = await connection.department.findUnique({
    where: { code }
  });

  if (existingDepartment) {
    throw new Error("Department code already exists");
  }

  return connection.department.create({
    data: {
      name: data.name,
      code,
      description: data.description
    }
  });
};

// GET ALL
export const getAllDepartments = async (
  connection: PrismaClient
) => {
  return connection.department.findMany({
    where: {
      status: "active"
    },
    orderBy: {
      name: "asc"
    }
  });
};

// GET BY ID
export const getDepartmentById = async (
  connection: PrismaClient,
  id: string
) => {
  const department = await connection.department.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!department) {
    throw new Error("Department not found");
  }

  return department;
};

// UPDATE
export const updateDepartment = async (
  connection: PrismaClient,
  id: string,
  data: UpdateDepartmentInput
) => {
  const department = await connection.department.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!department) {
    throw new Error("Department not found");
  }

  if (data.code) {
    const code = data.code.toUpperCase();

    const existingDepartment = await connection.department.findUnique({
      where: { code }
    });

    if (existingDepartment && existingDepartment.id !== id) {
      throw new Error("Department code already exists");
    }
  }

  return connection.department.update({
    where: { id },
    data: {
      ...data,
      ...(data.code && {
        code: data.code.toUpperCase()
      })
    }
  });
};

// DEACTIVATE
export const deactivateDepartment = async (
  connection: PrismaClient,
  id: string
) => {
  const department = await connection.department.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!department) {
    throw new Error("Department not found or already inactive");
  }

  return connection.department.update({
    where: { id },
    data: {
      status: "inactive"
    }
  });
};
