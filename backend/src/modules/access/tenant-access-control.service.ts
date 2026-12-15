
import { prisma } from "../../config/prisma.js";

// List all permissions that can be assigned to tenant companies.
export const getAvailableTenantPermissions = async () => {
  return prisma.permission.findMany({
    where: {
      NOT: {
        module: "PLATFORM"
      }
    },
    select: {
      id: true,
      code: true,
      name: true,
      module: true,
      description: true
    },
    orderBy: [
      { module: "asc" },
      { code: "asc" }
    ]
  });
};

// Get permissions currently approved for a company.
export const getTenantAllowedPermissions = async (
  tenantId: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      allowedPermissions: {
        select: {
          permission: {
            select: {
              id: true,
              code: true,
              name: true,
              module: true,
              description: true
            }
          }
        }
      }
    }
  });

  if (!tenant) {
    return null;
  }

  return {
    id: tenant.id,
    name: tenant.name,
    permissions: tenant.allowedPermissions.map(
      item => item.permission
    )
  };
};

// Get permissions assigned to a particular role in a company.
export const getTenantRolePermissions = async (
  tenantId: string,
  roleCode: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true }
  });

  if (!tenant) {
    return null;
  }

  const normalizedRoleCode = roleCode.trim().toUpperCase();

  const role = await prisma.role.findUnique({
    where: { code: normalizedRoleCode },
    select: {
      id: true,
      code: true,
      name: true
    }
  });

  if (!role || role.code === "SUPER_ADMIN") {
    return null;
  }

  const [allowedPermissions, assignedPermissions] =
    await Promise.all([
      prisma.tenantPermission.findMany({
        where: { tenantId },
        select: {
          permission: {
            select: {
              id: true,
              code: true,
              name: true,
              module: true
            }
          }
        },
        orderBy: {
          permission: {
            code: "asc"
          }
        }
      }),

      prisma.tenantRolePermission.findMany({
        where: {
          tenantId,
          roleCode: normalizedRoleCode
        },
        select: {
          permission: {
            select: {
              id: true,
              code: true,
              name: true,
              module: true
            }
          }
        },
        orderBy: {
          permission: {
            code: "asc"
          }
        }
      })
    ]);

  return {
    role,
    allowedPermissions: allowedPermissions.map(
      item => item.permission
    ),
    assignedPermissions: assignedPermissions.map(
      item => item.permission
    )
  };
};

// Update the permissions Super Admin allows a company to use.
export const updateTenantAllowedPermissions = async (
  tenantId: string,
  permissionIds: string[],
  actorId: string,
  ipAddress?: string,
  userAgent?: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true
    }
  });

  if (!tenant) {
    throw new Error("Tenant not found");
  }

  const uniquePermissionIds = [...new Set(permissionIds)];

  const permissions = await prisma.permission.findMany({
    where: {
      id: {
        in: uniquePermissionIds
      },
      NOT: {
        module: "PLATFORM"
      }
    },
    select: {
      id: true,
      code: true
    }
  });

  if (permissions.length !== uniquePermissionIds.length) {
    throw new Error(
      "One or more tenant permissions are invalid"
    );
  }

  return prisma.$transaction(async tx => {
    await tx.tenantPermission.deleteMany({
      where: { tenantId }
    });

    if (uniquePermissionIds.length > 0) {
      await tx.tenantPermission.createMany({
        data: uniquePermissionIds.map(permissionId => ({
          tenantId,
          permissionId
        })),
        skipDuplicates: true
      });
    }

    await tx.tenantRolePermission.deleteMany({
      where: {
        tenantId,
        ...(uniquePermissionIds.length > 0
          ? {
            permissionId: {
              notIn: uniquePermissionIds
            }
          }
          : {})
      }
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "TENANT_PERMISSIONS_UPDATED",
        entityType: "TENANT",
        entityId: tenantId,
        description:
          `Updated allowed permissions for company ${tenant.name}`,
        metadata: {
          permissionIds: uniquePermissionIds,
          permissionCodes: permissions.map(
            permission => permission.code
          )
        },
        ipAddress,
        userAgent
      }
    });

    return tx.tenant.findUnique({
      where: { id: tenantId },
      include: {
        allowedPermissions: {
          include: {
            permission: true
          }
        }
      }
    });
  });
};

// Assign permissions to a role within the company's approved limit.
export const updateTenantRolePermissions = async (
  tenantId: string,
  roleCode: string,
  permissionIds: string[],
  actorId: string,
  ipAddress?: string,
  userAgent?: string,
  actorType: "SUPER_ADMIN" | "COMPANY_ADMIN" = "SUPER_ADMIN"
) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true
    }
  });

  if (!tenant) {
    throw new Error("Tenant not found");
  }

  const normalizedRoleCode = roleCode.trim().toUpperCase();

  // Company Admin cannot modify ADMIN or SUPER_ADMIN roles.
  if (
    actorType === "COMPANY_ADMIN" &&
    (normalizedRoleCode === "ADMIN" ||
      normalizedRoleCode === "SUPER_ADMIN")
  ) {
    throw new Error(
      "Company Admin cannot modify this role"
    );
  }

  const role = await prisma.role.findUnique({
    where: { code: normalizedRoleCode },
    select: {
      id: true,
      code: true,
      name: true
    }
  });

  if (!role || role.code === "SUPER_ADMIN") {
    throw new Error("Invalid tenant role");
  }

  const uniquePermissionIds = [...new Set(permissionIds)];

  const allowedPermissions = await prisma.tenantPermission.findMany({
    where: {
      tenantId,
      permissionId: {
        in: uniquePermissionIds
      },
      permission: {
        NOT: {
          module: "PLATFORM"
        }
      }
    },
    select: {
      permissionId: true,
      permission: {
        select: {
          code: true
        }
      }
    }
  });

  if (allowedPermissions.length !== uniquePermissionIds.length) {
    throw new Error(
      "You cannot assign permissions that are not approved for this company"
    );
  }

  // Company Admin cannot delegate role-management permissions.
  if (
    actorType === "COMPANY_ADMIN" &&
    allowedPermissions.some(item =>
      [
        "ROLE:PERMISSION:READ",
        "ROLE:PERMISSION:UPDATE"
      ].includes(item.permission.code)
    )
  ) {
    throw new Error(
      "Company Admin cannot delegate role-management permissions"
    );
  }

  return prisma.$transaction(async tx => {
    await tx.tenantRolePermission.deleteMany({
      where: {
        tenantId,
        roleCode: normalizedRoleCode
      }
    });

    if (uniquePermissionIds.length > 0) {
      await tx.tenantRolePermission.createMany({
        data: uniquePermissionIds.map(permissionId => ({
          tenantId,
          roleCode: normalizedRoleCode,
          permissionId
        })),
        skipDuplicates: true
      });
    }

    await tx.auditLog.create({
      data: {
        actorId,
        action: "TENANT_ROLE_PERMISSIONS_UPDATED",
        entityType: "TENANT_ROLE",
        entityId: `${tenantId}:${normalizedRoleCode}`,
        description:
          `Updated ${role.name} permissions for company ${tenant.name}`,
        metadata: {
          tenantId,
          roleCode: normalizedRoleCode,
          actorType,
          permissionIds: uniquePermissionIds,
          permissionCodes: allowedPermissions.map(
            item => item.permission.code
          )
        },
        ipAddress,
        userAgent
      }
    });

    return tx.tenantRolePermission.findMany({
      where: {
        tenantId,
        roleCode: normalizedRoleCode
      },
      include: {
        permission: true
      },
      orderBy: {
        permission: {
          code: "asc"
        }
      }
    });
  });
};

// Get effective permissions for the currently logged-in tenant user.
// Get effective permissions for the currently logged-in tenant user.
export const getMyEffectivePermissions = async (
  tenantId: string,
  roleCode: string
) => {
  const normalizedRoleCode = roleCode.trim().toUpperCase();

  const [
    allowedPermissions,
    assignedPermissions,
    enabledTenantModules
  ] = await Promise.all([
    // Permissions approved for this company.
    prisma.tenantPermission.findMany({
      where: {
        tenantId,
        permission: {
          NOT: { module: "PLATFORM" }
        }
      },
      select: {
        permission: {
          select: {
            id: true,
            code: true,
            name: true,
            module: true,
            description: true
          }
        }
      }
    }),

    // Permissions assigned to the user's role.
    prisma.tenantRolePermission.findMany({
      where: {
        tenantId,
        roleCode: normalizedRoleCode,
        permission: {
          NOT: { module: "PLATFORM" }
        }
      },
      select: {
        permission: {
          select: {
            id: true,
            code: true,
            name: true,
            module: true,
            description: true
          }
        }
      }
    }),

    // Modules that are globally ACTIVE and enabled for this company.
    prisma.tenantModule.findMany({
      where: {
        tenantId,
        isEnabled: true,
        module: {
          is: {
            status: "ACTIVE"
          }
        }
      },
      select: {
        module: {
          select: {
            code: true
          }
        }
      }
    })
  ]);

  // Get the active module codes for this company.
  const activeModuleCodes = new Set(
    enabledTenantModules.map(item =>
      item.module.code.toUpperCase()
    )
  );

  // Get permissions approved for this company.
  const allowedCodes = new Set(
    allowedPermissions.map(item =>
      item.permission.code.toUpperCase()
    )
  );

  // Apply all three access checks.
  const effectivePermissions = assignedPermissions
    .map(item => item.permission)
    .filter(permission => {
      const permissionCode = permission.code.toUpperCase();
      const permissionModule = permission.module.toUpperCase();

      // Check 1: Permission must be approved for the company.
      if (!allowedCodes.has(permissionCode)) {
        return false;
      }

      // Resolve the parent ERP module.
      // Unmapped categories fall back to their own module code.
      const parentModule =
        PERMISSION_MODULE_MAP[permissionModule] ??
        permissionModule;

      // Check 2 and 3:
      // Parent module must be globally ACTIVE
      // and enabled for this company.
      return activeModuleCodes.has(parentModule);
    });

  return {
    role: normalizedRoleCode,
    permissions: effectivePermissions.map(
      permission => permission.code
    ),
    permissionDetails: effectivePermissions
  };
};

// Maps permission categories to their parent ERP modules.
const PERMISSION_MODULE_MAP: Record<string, string> = {
  HR: "HR",
  EMPLOYEE: "HR",
  DEPARTMENT: "HR",
  BRANCH: "HR",
  DESIGNATION: "HR",
  ATTENDANCE: "HR",
  LEAVE_TYPE: "HR",
  LEAVE_BALANCE: "HR",
  LEAVE: "HR",
  PROFILE: "HR",
  ROLE: "HR",

  PAYROLL: "PAYROLL",
  FINANCE: "FINANCE",
  SALES: "SALES",
  RAG: "RAG"
};