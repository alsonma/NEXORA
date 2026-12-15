
import { prisma } from "../../config/prisma.js";

const RBAC_PERMISSION_CODES = [
  "ROLE:PERMISSION:READ",
  "ROLE:PERMISSION:UPDATE"
];

const upgradeCompanyRBACPermissions = async () => {
  console.log("Starting company RBAC permission upgrade...");

  const permissions = await prisma.permission.findMany({
    where: {
      code: {
        in: RBAC_PERMISSION_CODES
      },
      module: {
        not: "PLATFORM"
      }
    },
    select: {
      id: true,
      code: true
    }
  });

  if (permissions.length !== RBAC_PERMISSION_CODES.length) {
    throw new Error(
      "Required RBAC permissions are missing. Run the access control seed first."
    );
  }

  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true
    }
  });

  let upgraded = 0;

  for (const tenant of tenants) {
    await prisma.$transaction(async tx => {
      await tx.tenantPermission.createMany({
        data: permissions.map(permission => ({
          tenantId: tenant.id,
          permissionId: permission.id
        })),
        skipDuplicates: true
      });

      await tx.tenantRolePermission.createMany({
        data: permissions.map(permission => ({
          tenantId: tenant.id,
          roleCode: "ADMIN",
          permissionId: permission.id
        })),
        skipDuplicates: true
      });
    });

    upgraded++;

    console.log(`Updated company: ${tenant.name}`);
  }

  console.log("Company RBAC permission upgrade completed.");
  console.log(`Companies processed: ${upgraded}`);
};

upgradeCompanyRBACPermissions()
  .catch(error => {
    console.error("Company RBAC permission upgrade failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
