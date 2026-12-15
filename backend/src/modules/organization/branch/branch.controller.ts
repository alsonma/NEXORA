
import type { Response, NextFunction } from "express";
import type { TenantRequest } from "../../platform/tenant/tenant.middleware.js";

import {
  createBranchSchema,
  updateBranchSchema
} from "./branch.validation.js";

import {
  createBranch,
  getAllBranches,
  getBranchById,
  updateBranch,
  deactivateBranch
} from "./branch.service.js";

// Safely extract the route parameter.
const getBranchId = (id: string | string[]): string => {
  return Array.isArray(id) ? id[0] : id;
};

// CREATE BRANCH
export const createBranchController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection is missing"
      });
    }

    const validation = createBranchSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid branch data",
        errors: validation.error.flatten()
      });
    }

    const branch = await createBranch(
      req.tenantDB,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Branch created successfully",
      data: branch
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL BRANCHES
export const getAllBranchesController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection is missing"
      });
    }

    const branches = await getAllBranches(req.tenantDB);

    return res.status(200).json({
      success: true,
      count: branches.length,
      data: branches
    });
  } catch (error) {
    next(error);
  }
};

// GET BRANCH BY ID
export const getBranchByIdController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection is missing"
      });
    }

    const branch = await getBranchById(
      req.tenantDB,
      getBranchId(req.params.id)
    );

    return res.status(200).json({
      success: true,
      data: branch
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE BRANCH
export const updateBranchController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection is missing"
      });
    }

    const validation = updateBranchSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid branch data",
        errors: validation.error.flatten()
      });
    }

    const branch = await updateBranch(
      req.tenantDB,
      getBranchId(req.params.id),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Branch updated successfully",
      data: branch
    });
  } catch (error) {
    next(error);
  }
};

// DEACTIVATE BRANCH
export const deactivateBranchController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection is missing"
      });
    }

    const branch = await deactivateBranch(
      req.tenantDB,
      getBranchId(req.params.id)
    );

    return res.status(200).json({
      success: true,
      message: "Branch deactivated successfully",
      data: branch
    });
  } catch (error) {
    next(error);
  }
};
