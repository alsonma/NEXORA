import {
  getMyEffectivePermissions
} from "./tenant-access-control.service.js";
import type {
  Response,
  NextFunction
} from "express";

import type {
  AuthRequest
} from "../auth/auth.middleware.js";

import {
  getTenantAllowedPermissions,
  getTenantRolePermissions,
  updateTenantRolePermissions
} from "./tenant-access-control.service.js";

import {
  updateTenantRolePermissionsSchema
} from "../platform/access-control/access-control.validation.js";

// View permissions approved for the logged-in company.
export const getMyCompanyPermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.user?.tenantId;

    if (!tenantId || req.user?.sessionType !== "TENANT") {
      res.status(403).json({
        success: false,
        message: "Tenant access is required"
      });
      return;
    }

    const result = await getTenantAllowedPermissions(tenantId);

    if (!result) {
      res.status(404).json({
        success: false,
        message: "Company not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Company permissions retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// View permissions assigned to a role in the logged-in company.
export const getMyCompanyRolePermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.user?.tenantId;
    const roleCode = req.params.roleCode;

    if (!tenantId || req.user?.sessionType !== "TENANT") {
      res.status(403).json({
        success: false,
        message: "Tenant access is required"
      });
      return;
    }

    if (typeof roleCode !== "string" || !roleCode.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid role code"
      });
      return;
    }

    const result = await getTenantRolePermissions(
      tenantId,
      roleCode
    );

    if (!result) {
      res.status(404).json({
        success: false,
        message: "Company role not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Company role permissions retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// Update permissions assigned to a role in the logged-in company.
export const changeMyCompanyRolePermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.user?.tenantId;
    const actorId = req.user?.userId;
    const roleCode = req.params.roleCode;

    if (!tenantId || req.user?.sessionType !== "TENANT") {
      res.status(403).json({
        success: false,
        message: "Tenant access is required"
      });
      return;
    }

    if (!actorId) {
      res.status(401).json({
        success: false,
        message: "Please authenticate first"
      });
      return;
    }

    if (typeof roleCode !== "string" || !roleCode.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid role code"
      });
      return;
    }

    // Company Admin cannot modify the ADMIN role.
    if (roleCode.trim().toUpperCase() === "ADMIN") {
      res.status(403).json({
        success: false,
        message: "Company Admin cannot modify the ADMIN role"
      });
      return;
    }

    const validation =
      updateTenantRolePermissionsSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid role permission data",
        errors: validation.error.flatten()
      });
      return;
    }

    const result = await updateTenantRolePermissions(
      tenantId,
      roleCode,
      validation.data.permissionIds,
      actorId,
      req.ip,
      req.get("user-agent"),
      "COMPANY_ADMIN"
    );

    res.status(200).json({
      success: true,
      message: "Company role permissions updated successfully",
      data: result
    });
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message === "Tenant not found" ||
        error.message === "Invalid tenant role"
      ) {
        res.status(404).json({
          success: false,
          message: error.message
        });
        return;
      }

      if (
        error.message ===
          "You cannot assign permissions that are not approved for this company" ||
        error.message ===
          "Company Admin cannot modify this role"
      ) {
        res.status(403).json({
          success: false,
          message: error.message
        });
        return;
      }
    }

    next(error);
  }
};

export const getMyEffectivePermissionsController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.user?.tenantId;
    const roleCode = req.user?.role;

    if (
      !tenantId ||
      !roleCode ||
      req.user?.sessionType !== "TENANT"
    ) {
      res.status(403).json({
        success: false,
        message: "Tenant access is required"
      });
      return;
    }

    const result = await getMyEffectivePermissions(
      tenantId,
      roleCode
    );

    res.status(200).json({
      success: true,
      message: "Your effective permissions retrieved successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
