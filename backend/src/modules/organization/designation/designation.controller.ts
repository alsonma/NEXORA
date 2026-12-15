
import type { Response, NextFunction } from "express";

import type {
  TenantRequest
} from "../../platform/tenant/tenant.middleware.js";

import {
  createDesignationSchema,
  updateDesignationSchema
} from "./designation.validation.js";

import {
  createDesignation,
  getAllDesignations,
  getDesignationById,
  updateDesignation,
  deactivateDesignation
} from "./designation.service.js";

const getDesignationId = (
  id: string | string[]
): string => {
  return Array.isArray(id) ? id[0] : id;
};

// CREATE DESIGNATION
export const createDesignationController = async (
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

    const validation = createDesignationSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid designation data",
        errors: validation.error.flatten()
      });
    }

    const designation = await createDesignation(
      req.tenantDB,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Designation created successfully",
      data: designation
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL DESIGNATIONS
export const getAllDesignationsController = async (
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

    const designations = await getAllDesignations(req.tenantDB);

    return res.status(200).json({
      success: true,
      count: designations.length,
      data: designations
    });
  } catch (error) {
    next(error);
  }
};

// GET DESIGNATION BY ID
export const getDesignationByIdController = async (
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

    const designation = await getDesignationById(
      req.tenantDB,
      getDesignationId(req.params.id)
    );

    return res.status(200).json({
      success: true,
      data: designation
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE DESIGNATION
export const updateDesignationController = async (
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

    const validation = updateDesignationSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid designation data",
        errors: validation.error.flatten()
      });
    }

    const designation = await updateDesignation(
      req.tenantDB,
      getDesignationId(req.params.id),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Designation updated successfully",
      data: designation
    });
  } catch (error) {
    next(error);
  }
};

// DEACTIVATE DESIGNATION
export const deactivateDesignationController = async (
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

    const designation = await deactivateDesignation(
      req.tenantDB,
      getDesignationId(req.params.id)
    );

    return res.status(200).json({
      success: true,
      message: "Designation deactivated successfully",
      data: designation
    });
  } catch (error) {
    next(error);
  }
};
