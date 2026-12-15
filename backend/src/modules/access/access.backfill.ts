
import { prisma } from "../../config/prisma.js";

const backfillTenantPermissions = async (): Promise<void> => {
  console.log("Starting company-specific permission backfill...");

  // 1. Fetch all existing companies.
  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true
    }
  });

  if (tenants.length === 0) {
    console.log("No companies found. Nothing to backfill.");
    return;
  }

  // 2. Fetch tenant roles and their existing global permissions.
  // Platform permissions are deliberately excluded.
  const roles = await prisma.role.findMany({
    where: {
      code: {
        not: "SUPER_ADMIN"
      }
    },
    include: {
      permissions: {
        where: {
          permission: {
            module: {
              not: "PLATFORM"
            }
          }
        },
        select: {
          permissionId: true
        }
      }
    }
  });

  if (roles.length === 0) {
    throw new Error(
      "No tenant roles found. Run the access control seed first."
    );
  }

  let totalRoleAssignments = 0;
  let totalAllowedPermissions = 0;

  // 3. Process each company independently.
  for (const tenant of tenants) {
    const rolePermissionData = roles.flatMap((role) =>
      role.permissions.map((rolePermission) => ({
        tenantId: tenant.id,
        roleCode: role.code,
        permissionId: rolePermission.permissionId
      }))
    );

    // Company permission limit is the union of permissions
    // assigned to all its tenant roles.
    const permissionIds = [
      ...new Set(
        rolePermissionData.map((item) => item.permissionId)
      )
    ];

    const tenantPermissionData = permissionIds.map(
      (permissionId) => ({
        tenantId: tenant.id,
        permissionId
      })
    );

    // 4. Insert without overwriting existing custom assignments.
    await prisma.$transaction(async (tx) => {
      const allowedResult =
        await tx.tenantPermission.createMany({
          data: tenantPermissionData,
          skipDuplicates: true
        });

      const roleResult =
        await tx.tenantRolePermission.createMany({
          data: rolePermissionData,
          skipDuplicates: true
        });

      totalAllowedPermissions += allowedResult.count;
      totalRoleAssignments += roleResult.count;
    });

    console.log(`Processed company: ${tenant.name}`);
  }

  console.log("--------------------------------");
  console.log("Permission backfill completed.");
  console.log(`Companies processed: ${tenants.length}`);
  console.log(
    `Company permissions inserted: ${totalAllowedPermissions}`
  );
  console.log(
    `Role permissions inserted: ${totalRoleAssignments}`
  );
  console.log("--------------------------------");
};

// Run the backfill.
try {
  await backfillTenantPermissions();
} catch (error) {
  console.error("Permission backfill failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
