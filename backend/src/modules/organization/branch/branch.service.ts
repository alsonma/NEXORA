
import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

import type {
  CreateBranchInput,
  UpdateBranchInput
} from "./branch.validation.js";

// CREATE BRANCH
export const createBranch = async (
  connection: PrismaClient,
  data: CreateBranchInput
) => {
  const code = data.code.toUpperCase();

  const existingBranch = await connection.branch.findUnique({
    where: { code }
  });

  if (existingBranch) {
    throw new Error("Branch code already exists");
  }

  // Only one active head office is allowed per tenant.
  if (data.isHeadOffice) {
    const existingHeadOffice = await connection.branch.findFirst({
      where: {
        isHeadOffice: true,
        status: "active"
      }
    });

    if (existingHeadOffice) {
      throw new Error("This company already has an active head office");
    }
  }

  return connection.branch.create({
    data: {
      ...data,
      code
    }
  });
};

// GET ALL ACTIVE BRANCHES
export const getAllBranches = async (
  connection: PrismaClient
) => {
  return connection.branch.findMany({
    where: {
      status: "active"
    },
    orderBy: [
      { isHeadOffice: "desc" },
      { name: "asc" }
    ]
  });
};

// GET BRANCH BY ID
export const getBranchById = async (
  connection: PrismaClient,
  id: string
) => {
  const branch = await connection.branch.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!branch) {
    throw new Error("Branch not found");
  }

  return branch;
};

// UPDATE BRANCH
export const updateBranch = async (
  connection: PrismaClient,
  id: string,
  data: UpdateBranchInput
) => {
  const currentBranch = await connection.branch.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!currentBranch) {
    throw new Error("Branch not found");
  }

  // Check duplicate branch code.
  if (data.code) {
    const existingBranch = await connection.branch.findFirst({
      where: {
        code: data.code.toUpperCase(),
        id: { not: id }
      }
    });

    if (existingBranch) {
      throw new Error("Branch code already exists");
    }
  }

  // Check whether another active head office exists.
  if (data.isHeadOffice === true && !currentBranch.isHeadOffice) {
    const existingHeadOffice = await connection.branch.findFirst({
      where: {
        id: { not: id },
        isHeadOffice: true,
        status: "active"
      }
    });

    if (existingHeadOffice) {
      throw new Error("This company already has an active head office");
    }
  }

  return connection.branch.update({
    where: { id },
    data: {
      ...data,
      ...(data.code && {
        code: data.code.toUpperCase()
      })
    }
  });
};

// DEACTIVATE BRANCH
export const deactivateBranch = async (
  connection: PrismaClient,
  id: string
) => {
  const branch = await connection.branch.findFirst({
    where: {
      id,
      status: "active"
    }
  });

  if (!branch) {
    throw new Error("Branch not found or already inactive");
  }

  return connection.branch.update({
    where: { id },
    data: {
      status: "inactive",
      isHeadOffice: false
    }
  });
};
