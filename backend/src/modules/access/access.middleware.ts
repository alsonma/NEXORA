
import type {
  Response,
  NextFunction
} from "express";

import type {
  AuthRequest
} from "../auth/auth.middleware.js";

import { prisma } from "../../config/prisma.js";

// Role-based authorization for tenant users.
export const authorizeRoles = (...allowedRoles: string[]) => {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please authenticate first"
      });
    }

    if (req.user.sessionType !== "TENANT") {
      return res.status(403).json({
        success: false,
        message: "Tenant access is required"
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource"
      });
    }

    next();
  };
};

// Global permission verification for platform users.
const checkPlatformRolePermissions = async (
  roleCode: string,
  requiredPermissions: string[]
): Promise<boolean> => {
  const role = await prisma.role.findUnique({
    where: {
      code: roleCode
    },
    include: {
      permissions: {
        include: {
          permission: {
            select: {
              code: true
            }
          }
        }
      }
    }
  });

  if (!role) {
    return false;
  }

  const assignedCodes = role.permissions.map(
    (rolePermission) => rolePermission.permission.code.toUpperCase()
  );

  return requiredPermissions.every(
    (permission) => assignedCodes.includes(permission)
  );
};

// Company-specific permission verification for tenant users.
const checkTenantRolePermissions = async (
  tenantId: string,
  roleCode: string,
  requiredPermissions: string[]
): Promise<boolean> => {
  // Get permissions assigned to this role in this company.
  const rolePermissions = await prisma.tenantRolePermission.findMany({
    where: {
      tenantId,
      roleCode,
      permission: {
        code: {
          in: requiredPermissions
        }
      }
    },
    select: {
      permission: {
        select: {
          code: true
        }
      }
    }
  });

  // Get permissions authorized for this company by Super Admin.
  const tenantPermissions = await prisma.tenantPermission.findMany({
    where: {
      tenantId,
      permission: {
        code: {
          in: requiredPermissions
        }
      }
    },
    select: {
      permission: {
        select: {
          code: true
        }
      }
    }
  });

  const assignedCodes = new Set(
    rolePermissions.map(
      (item) => item.permission.code.toUpperCase()
    )
  );

  const allowedCodes = new Set(
    tenantPermissions.map(
      (item) => item.permission.code.toUpperCase()
    )
  );

  // Every required permission must be both:
  // 1. Assigned to the role.
  // 2. Authorized for the company by Super Admin.
  return requiredPermissions.every(
    (permission) =>
      assignedCodes.has(permission) &&
      allowedCodes.has(permission)
  );
};

// Permission-based authorization for tenant users.
export const authorizePermissions = (
  ...requiredPermissions: string[]
) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Please authenticate first"
        });
      }

      if (
        req.user.sessionType !== "TENANT" ||
        !req.user.tenantId
      ) {
        return res.status(403).json({
          success: false,
          message: "Tenant access is required"
        });
      }

      if (
        requiredPermissions.length === 0 ||
        requiredPermissions.some(
          (permission) =>
            permission.toUpperCase().startsWith("PLATFORM:")
        )
      ) {
        return res.status(500).json({
          success: false,
          message: "Invalid tenant permission configuration"
        });
      }

      const normalizedPermissions = requiredPermissions.map(
        (permission) => permission.toUpperCase()
      );

      const hasPermissions = await checkTenantRolePermissions(
        req.user.tenantId,
        req.user.role,
        normalizedPermissions
      );

      if (!hasPermissions) {
        return res.status(403).json({
          success: false,
          message: "You do not have the required permissions"
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Permission-based authorization for platform users.
export const authorizePlatformPermissions = (
  ...requiredPermissions: string[]
) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Please authenticate first"
        });
      }

      if (
        req.user.sessionType !== "PLATFORM" ||
        req.user.role !== "SUPER_ADMIN"
      ) {
        return res.status(403).json({
          success: false,
          message: "Platform administrator access is required"
        });
      }

      if (
        requiredPermissions.length === 0 ||
        requiredPermissions.some(
          (permission) =>
            !permission.toUpperCase().startsWith("PLATFORM:")
        )
      ) {
        return res.status(500).json({
          success: false,
          message: "Invalid platform permission configuration"
        });
      }

      const normalizedPermissions = requiredPermissions.map(
        (permission) => permission.toUpperCase()
      );

      const hasPermissions = await checkPlatformRolePermissions(
        req.user.role,
        normalizedPermissions
      );

      if (!hasPermissions) {
        return res.status(403).json({
          success: false,
          message: "You do not have the required platform permissions"
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

 // Module-level authorization for tenant users.
export const authorizeModule = (moduleCode: string) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Please authenticate first"
        });
      }

      if (
        req.user.sessionType !== "TENANT" ||
        !req.user.tenantId
      ) {
        return res.status(403).json({
          success: false,
          message: "Tenant access is required"
        });
      }

      const normalizedModuleCode = moduleCode.toUpperCase();

      const activeTenantModule = await prisma.tenantModule.findFirst({
        where: {
          tenantId: req.user.tenantId,
          isEnabled: true,
          module: {
            is: {
              code: normalizedModuleCode,
              status: "ACTIVE"
            }
          }
        }
      });

      if (!activeTenantModule) {
        return res.status(403).json({
          success: false,
          message: `${normalizedModuleCode} module is not available for this company`
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
