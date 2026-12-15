
import { prisma } from "../../../config/prisma.js";

export const getPlatformRoles = async () => {
  return prisma.role.findMany({
    where: {
      OR: [
        { code: "SUPER_ADMIN" },
        { isSystemRole: false }
      ]
    },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      isSystemRole: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          permissions: true,
          platformUsers: true
        }
      }
    },
    orderBy: {
      createdAt: "asc"
    }
  });
};

export const getCompanyRoles = async () => {
  return prisma.role.findMany({
    where: {
      NOT: {
        code: "SUPER_ADMIN"
      }
    },
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      isSystemRole: true,
      createdAt: true,
      updatedAt: true
    },
    orderBy: {
      createdAt: "asc"
    }
  });
};

export const getPlatformPermissions = async () => {
  return prisma.permission.findMany({
    where: {
      module: "PLATFORM"
    },
    select: {
      id: true,
      code: true,
      name: true,
      module: true,
      description: true
    },
    orderBy: {
      code: "asc"
    }
  });
};

export const getRolePermissions = async (roleId: string) => {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: {
      id: true,
      code: true,
      name: true,
      isSystemRole: true,
      permissions: {
        select: {
          permission: {
            select: {
              id: true,
              code: true,
              name: true,
              module: true
            }
          }
        }
      }
    }
  });

  if (!role) {
    return null;
  }

  return {
    ...role,
    permissions: role.permissions.map(item => item.permission)
  };
};

export const updateRolePermissions = async (
  roleId: string,
  permissionIds: string[]
) => {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: {
      id: true,
      code: true,
      isSystemRole: true
    }
  });

  if (!role) {
    throw new Error("Role not found");
  }

  if (role.code === "SUPER_ADMIN" || role.isSystemRole) {
    throw new Error("System roles cannot be modified");
  }

  const permissions = await prisma.permission.findMany({
    where: {
      id: { in: permissionIds },
      module: "PLATFORM"
    },
    select: {
      id: true
    }
  });

  if (permissions.length !== permissionIds.length) {
    throw new Error("One or more permissions are invalid");
  }

  return prisma.$transaction(async tx => {
    await tx.rolePermission.deleteMany({
      where: { roleId }
    });

    await tx.rolePermission.createMany({
      data: permissions.map(permission => ({
        roleId,
        permissionId: permission.id
      })),
      skipDuplicates: true
    });

    return tx.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    });
  });
};
