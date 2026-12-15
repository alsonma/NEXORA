
import type { Response, NextFunction } from "express";

import type {
  TenantRequest
} from "../../platform/tenant/tenant.middleware.js";

import {
  createEmployeeSchema,
  updateEmployeeSchema
} from "./employee.validation.js";

import {
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  getMyEmployeeProfile,
  updateEmployee,
  deactivateEmployee,
  getEmployeeDashboardSummary
} from "./employee.service.js";

import { updateMyEmployeeProfile } from "./employee.service.js";
import { updateMyProfileSchema } from "./employee.validation.js";

const getEmployeeId = (
  id: string | string[]
): string => {
  return Array.isArray(id) ? id[0] : id;
};

// CREATE EMPLOYEE
export const createEmployeeController = async (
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

    const validation = createEmployeeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee data",
        errors: validation.error.flatten()
      });
    }

    const employee = await createEmployee(
      req.tenantDB,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Employee created successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL EMPLOYEES

export const getAllEmployeesController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection not available"
      });
    }

    const getQueryString = (value: unknown): string | undefined => {
      return typeof value === "string" ? value : undefined;
    };

    const getQueryNumber = (value: unknown): number | undefined => {
      if (typeof value !== "string") return undefined;

      const parsed = Number(value);

      return Number.isInteger(parsed) && parsed > 0
        ? parsed
        : undefined;
    };

    const result = await getAllEmployees(req.tenantDB, {
      page: getQueryNumber(req.query.page),
      limit: getQueryNumber(req.query.limit),
      search: getQueryString(req.query.search),
      departmentId: getQueryString(req.query.departmentId),
      branchId: getQueryString(req.query.branchId),
      employmentStatus: getQueryString(req.query.employmentStatus),
      sortBy: getQueryString(req.query.sortBy),
      sortOrder: getQueryString(req.query.sortOrder)
    });

    return res.status(200).json({
      success: true,
      message: "Employees retrieved successfully",
      data: result.employees,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
};


// GET EMPLOYEE BY ID
export const getEmployeeByIdController = async (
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

    const employee = await getEmployeeById(
      req.tenantDB,
      getEmployeeId(req.params.id)
    );

    return res.status(200).json({
      success: true,
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

// GET LOGGED-IN EMPLOYEE PROFILE
export const getMyEmployeeProfileController = async (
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

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const employee = await getMyEmployeeProfile(
      req.tenantDB,
      req.user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Employee profile retrieved successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE EMPLOYEE
export const updateEmployeeController = async (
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

    const validation = updateEmployeeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee data",
        errors: validation.error.flatten()
      });
    }

    const employee = await updateEmployee(
      req.tenantDB,
      getEmployeeId(req.params.id),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

// DEACTIVATE EMPLOYEE
export const deactivateEmployeeController = async (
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

    const employee = await deactivateEmployee(
      req.tenantDB,
      getEmployeeId(req.params.id)
    );

    return res.status(200).json({
      success: true,
      message: "Employee deactivated successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyEmployeeProfileController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection not available"
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const validation = updateMyProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten()
      });
    }

    const employee = await updateMyEmployeeProfile(
      req.tenantDB,
      req.user.userId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Your profile has been updated successfully",
      data: employee
    });
  } catch (error) {
    next(error);
  }
};


export const getEmployeeDashboardSummaryController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection not available"
      });
    }

    const summary = await getEmployeeDashboardSummary(
      req.tenantDB
    );

    return res.status(200).json({
      success: true,
      message: "Employee dashboard summary retrieved successfully",
      data: summary
    });
  } catch (error) {
    next(error);
  }
};
