
import type {
  Response,
  NextFunction,
  RequestHandler
} from "express";

import type {
  AuthRequest
} from "../../auth/auth.middleware.js";

import {
  getPlatformRoles,
  getPlatformPermissions,
  getRolePermissions,
  updateRolePermissions,
  getCompanyRoles
} from "./access-control.service.js";

import {
  getAvailableTenantPermissions,
  getTenantAllowedPermissions,
  getTenantRolePermissions,
  updateTenantAllowedPermissions,
  updateTenantRolePermissions
} from "../../access/tenant-access-control.service.js";

import {
  updateRolePermissionsSchema,
  updateTenantPermissionsSchema,
  updateTenantRolePermissionsSchema
} from "./access-control.validation.js";

// -----------------------------
// Company role controller
// -----------------------------

export const listCompanyRoles: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const roles = await getCompanyRoles();

    res.status(200).json({
      success: true,
      message: "Company roles retrieved successfully",
      data: roles
    });
  } catch (error) {
    next(error);
  }
};

// -----------------------------
// Existing platform controllers
// -----------------------------

export const listPlatformRoles = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const roles = await getPlatformRoles();

    res.status(200).json({
      success: true,
      message: "Platform roles retrieved successfully",
      data: roles
    });
  } catch (error) {
    next(error);
  }
};

export const listPlatformPermissions = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const permissions = await getPlatformPermissions();

    res.status(200).json({
      success: true,
      message: "Platform permissions retrieved successfully",
      data: permissions
    });
  } catch (error) {
    next(error);
  }
};

export const getPlatformRoleDetails = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const roleId = req.params.roleId;

    if (typeof roleId !== "string" || !roleId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid role ID"
      });
      return;
    }

    const role = await getRolePermissions(roleId);

    if (!role) {
      res.status(404).json({
        success: false,
        message: "Role not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Role details retrieved successfully",
      data: role
    });
  } catch (error) {
    next(error);
  }
};

export const changeRolePermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const roleId = req.params.roleId;

    if (typeof roleId !== "string" || !roleId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid role ID"
      });
      return;
    }

    const validation = updateRolePermissionsSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid permission data",
        errors: validation.error.flatten()
      });
      return;
    }

    const role = await updateRolePermissions(
      roleId,
      validation.data.permissionIds
    );

    res.status(200).json({
      success: true,
      message: "Role permissions updated successfully",
      data: role
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Role not found") {
        res.status(404).json({
          success: false,
          message: error.message
        });
        return;
      }

      if (
        error.message === "System roles cannot be modified" ||
        error.message === "One or more permissions are invalid"
      ) {
        res.status(400).json({
          success: false,
          message: error.message
        });
        return;
      }
    }

    next(error);
  }
};

// -------------------------------------
// Company permission management
// Super Admin controllers
// -------------------------------------

export const listAvailableTenantPermissions = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const permissions = await getAvailableTenantPermissions();

    res.status(200).json({
      success: true,
      message: "Available company permissions retrieved successfully",
      data: permissions
    });
  } catch (error) {
    next(error);
  }
};

export const getCompanyAllowedPermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.params.tenantId;

    if (typeof tenantId !== "string" || !tenantId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID"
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

export const changeCompanyAllowedPermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.params.tenantId;

    if (typeof tenantId !== "string" || !tenantId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID"
      });
      return;
    }

    const validation = updateTenantPermissionsSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid company permission data",
        errors: validation.error.flatten()
      });
      return;
    }

    const actorId = req.user?.userId;

    if (!actorId) {
      res.status(401).json({
        success: false,
        message: "Please authenticate first"
      });
      return;
    }

    const result = await updateTenantAllowedPermissions(
      tenantId,
      validation.data.permissionIds,
      actorId,
      req.ip,
      req.get("user-agent")
    );

    res.status(200).json({
      success: true,
      message: "Company permissions updated successfully",
      data: result
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Tenant not found") {
      res.status(404).json({
        success: false,
        message: "Company not found"
      });
      return;
    }

    if (
      error instanceof Error &&
      error.message === "One or more tenant permissions are invalid"
    ) {
      res.status(400).json({
        success: false,
        message: error.message
      });
      return;
    }

    next(error);
  }
};

export const getCompanyRolePermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.params.tenantId;
    const roleCode = req.params.roleCode;

    if (
      typeof tenantId !== "string" ||
      !tenantId.trim() ||
      typeof roleCode !== "string" ||
      !roleCode.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID or role code"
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
        message: "Company or tenant role not found"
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

export const changeCompanyRolePermissions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.params.tenantId;
    const roleCode = req.params.roleCode;

    if (
      typeof tenantId !== "string" ||
      !tenantId.trim() ||
      typeof roleCode !== "string" ||
      !roleCode.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID or role code"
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

    const actorId = req.user?.userId;

    if (!actorId) {
      res.status(401).json({
        success: false,
        message: "Please authenticate first"
      });
      return;
    }

    const result = await updateTenantRolePermissions(
      tenantId,
      roleCode,
      validation.data.permissionIds,
      actorId,
      req.ip,
      req.get("user-agent")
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
        "You cannot assign permissions that are not approved for this company"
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
