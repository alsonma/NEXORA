
import { randomBytes } from "node:crypto";
import { Pool } from "pg";

import { prisma } from "../../../config/prisma.js";
import { env } from "../../../config/env.js";
import { getTenantDB } from "../../../config/tenantDB.js";

import type {
  RegisterTenantInput,
  UpdateCompanyProfileInput
} from "./tenant.validation.js";

import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

// Convert company name into a URL-friendly slug.
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
};

// Validate and safely quote a PostgreSQL database identifier.
const quoteDatabaseName = (databaseName: string): string => {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName)) {
    throw new Error("Invalid tenant database name");
  }

  return `"${databaseName}"`;
};

// Map permission module names to their parent ERP modules.
const getPermissionModules = (
  moduleCodes: string[]
): string[] => {
  const permissionModuleMap: Record<string, string[]> = {
    HR: [
      "EMPLOYEE",
      "DEPARTMENT",
      "BRANCH",
      "DESIGNATION",
      "ATTENDANCE",
      "LEAVE_TYPE",
      "LEAVE_BALANCE",
      "LEAVE",
      "PROFILE",
      "ROLE"
    ],

    PAYROLL: [
      "PAYROLL"
    ],

    FINANCE: [
      "FINANCE"
    ],

    SALES: [
      "SALES"
    ],

    // RAG permissions are included when the company
    // selects the AI Knowledge Assistant module.
    RAG: [
      "RAG"
    ]
  };

  return [
    ...new Set(
      moduleCodes.flatMap(
        (moduleCode) => permissionModuleMap[moduleCode] ?? []
      )
    )
  ];
};

// Create a separate PostgreSQL database for the company.
const createTenantDatabase = async (
  databaseName: string
): Promise<void> => {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 1
  });

  try {
    const quotedName = quoteDatabaseName(databaseName);

    const existingDatabase = await pool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName]
    );

    if (existingDatabase.rowCount && existingDatabase.rowCount > 0) {
      throw new Error("Tenant database already exists");
    }

    await pool.query(`CREATE DATABASE ${quotedName}`);
  } finally {
    await pool.end();
  }
};

// Apply Prisma migrations to the newly created tenant database.
const migrateTenantDatabase = async (
  databaseName: string
): Promise<void> => {
  const template = env.TENANT_DATABASE_URL_TEMPLATE;

  if (!template || !template.includes("{databaseName}")) {
    throw new Error(
      "TENANT_DATABASE_URL_TEMPLATE must contain {databaseName}"
    );
  }

  const tenantDatabaseUrl = template.replace(
    "{databaseName}",
    databaseName
  );

  try {
    await execAsync(
      "npx prisma migrate deploy --config prisma.tenant.config.ts",
      {
        env: {
          ...process.env,
          TENANT_DATABASE_URL: tenantDatabaseUrl
        },
        windowsHide: true
      }
    );

    console.log(
      `Tenant migrations applied successfully: ${databaseName}`
    );
  } catch (error) {
    console.error(
      `Tenant migration failed: ${databaseName}`,
      error
    );

    throw new Error("Failed to initialize tenant database tables");
  }
};

// Remove a tenant database if tenant registration fails.
const dropTenantDatabase = async (
  databaseName: string
): Promise<void> => {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 1
  });

  try {
    const quotedName = quoteDatabaseName(databaseName);

    await pool.query(
      `DROP DATABASE IF EXISTS ${quotedName} WITH (FORCE)`
    );
  } finally {
    await pool.end();
  }
};

// Register a new company and initialize its company-specific
// database, selected ERP modules, and permissions.
export const registerTenant = async (
  data: RegisterTenantInput
) => {
  const baseSlug = generateSlug(data.name);

  if (!baseSlug) {
    throw new Error("Invalid company name");
  }

  const requestedModuleCodes = [
    ...new Set(data.moduleCodes)
  ];

  if (requestedModuleCodes.length === 0) {
    throw new Error("Select at least one ERP module");
  }

  let slug = baseSlug;
  let databaseName = "";

  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt > 0) {
      slug = `${baseSlug}-${randomBytes(3).toString("hex")}`;
    }

    databaseName = `nexora_${slug.replace(/-/g, "_")}`;

    const existingTenant = await prisma.tenant.findFirst({
      where: {
        OR: [
          { slug },
          { databaseName }
        ]
      }
    });

    if (!existingTenant) {
      break;
    }

    if (attempt === 4) {
      throw new Error(
        "Could not generate a unique company identifier"
      );
    }
  }

  let databaseCreated = false;

  try {
    // 1. Verify that every requested module exists and is ACTIVE.
    const activeModules = await prisma.module.findMany({
      where: {
        code: {
          in: requestedModuleCodes
        },
        status: "ACTIVE"
      },
      select: {
        id: true,
        code: true,
        name: true
      }
    });

    const activeModuleCodes = new Set(
      activeModules.map((module) => module.code)
    );

    const unavailableModules = requestedModuleCodes.filter(
      (code) => !activeModuleCodes.has(code)
    );

    if (unavailableModules.length > 0) {
      throw new Error(
        `These modules are unavailable: ${unavailableModules.join(", ")}`
      );
    }

    // 2. Create the company's separate database.
    await createTenantDatabase(databaseName);
    databaseCreated = true;

    // 3. Apply tenant database migrations.
    await migrateTenantDatabase(databaseName);

    // 4. Determine which permission categories belong
    //    to the selected ERP modules.
    const allowedPermissionModules = getPermissionModules(
      requestedModuleCodes
    );

    // 5. Create the company, activate modules, and initialize
    //    company-specific permissions in one platform transaction.
    const tenant = await prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          name: data.name,
          slug,
          businessType: data.businessType,
          databaseName,
          status: "active",

          // Company profile
          industry: data.industry,
          registrationNumber: data.registrationNumber,
          taxId: data.taxId,
          companyEmail: data.companyEmail,
          companyPhone: data.companyPhone,
          website: data.website,
          description: data.description,

          // Company address
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2,
          city: data.city,
          state: data.state,
          postalCode: data.postalCode,
          country: data.country,

          // Company preferences
          timezone: data.timezone,
          currency: data.currency,
          employeeCountRange: data.employeeCountRange
        }
      });

      // 6. Enable the selected modules for this company.
      await tx.tenantModule.createMany({
        data: activeModules.map((module) => ({
          tenantId: newTenant.id,
          moduleId: module.id,
          isEnabled: true,
          enabledAt: new Date()
        }))
      });

      // 7. Read tenant roles and only the permissions
      //    associated with the selected modules.
      const roles = await tx.role.findMany({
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
                  in: allowedPermissionModules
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

      // 8. The ADMIN role must have permissions for
      //    at least one of the selected modules.
      const adminRole = roles.find(
        (role) => role.code === "ADMIN"
      );

      if (!adminRole || adminRole.permissions.length === 0) {
        throw new Error(
          "ADMIN role permissions are missing for the selected modules. Run the access control seed first."
        );
      }

      // 9. Build company-specific role assignments.
      const rolePermissionData = roles.flatMap((role) =>
        role.permissions.map((rolePermission) => ({
          tenantId: newTenant.id,
          roleCode: role.code,
          permissionId: rolePermission.permissionId
        }))
      );

      // 10. Company-level permission allowlist is the union
      //     of permissions assigned to its tenant roles.
      const permissionIds = [
        ...new Set(
          rolePermissionData.map(
            (item) => item.permissionId
          )
        )
      ];

      if (permissionIds.length === 0) {
        throw new Error(
          "No tenant permissions are available for this company."
        );
      }

      const tenantPermissionData = permissionIds.map(
        (permissionId) => ({
          tenantId: newTenant.id,
          permissionId
        })
      );

      // 11. Save the company's allowed permissions.
      await tx.tenantPermission.createMany({
        data: tenantPermissionData,
        skipDuplicates: true
      });

      // 12. Save the company's role-specific permissions.
      if (rolePermissionData.length > 0) {
        await tx.tenantRolePermission.createMany({
          data: rolePermissionData,
          skipDuplicates: true
        });
      }

      return newTenant;
    });

    console.log(
      `Tenant PostgreSQL database created: ${databaseName}`
    );

    console.log(
      `Company profile initialized: ${tenant.name}`
    );

    console.log(
      `Enabled ERP modules: ${requestedModuleCodes.join(", ")}`
    );

    console.log(
      `Company-specific permissions initialized: ${tenant.name}`
    );

    return tenant;
  } catch (error) {
    console.error("Tenant registration failed:", error);

    if (databaseCreated) {
      try {
        await dropTenantDatabase(databaseName);
      } catch (cleanupError) {
        console.error(
          "Tenant database cleanup failed:",
          cleanupError
        );
      }
    }

    throw new Error(
      "Company registration failed. Tenant database, modules, or permissions could not be initialized."
    );
  }
};

// ==========================================
// SUPER ADMIN — GET ALL COMPANIES
// ==========================================

export const getAllTenants = async () => {
  return prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      businessType: true,
      industry: true,
      status: true,
      createdAt: true,
      updatedAt: true,

      tenantModules: {
        select: {
          isEnabled: true,
          module: {
            select: {
              code: true,
              name: true,
              status: true
            }
          }
        }
      },

      _count: {
        select: {
          memberships: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });
};

// ==========================================
// SUPER ADMIN — GET COMPANY DETAILS AND EMPLOYEES
// ==========================================

export const getTenantById = async (
  tenantId: string
) => {
  const tenant = await prisma.tenant.findUnique({
    where: {
      id: tenantId
    },
    select: {
      id: true,
      name: true,
      slug: true,
      businessType: true,
      industry: true,
      registrationNumber: true,
      taxId: true,
      companyEmail: true,
      companyPhone: true,
      website: true,
      description: true,
      logoUrl: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      state: true,
      postalCode: true,
      country: true,
      timezone: true,
      currency: true,
      employeeCountRange: true,
      status: true,
      databaseName: true,
      createdAt: true,
      updatedAt: true,

      tenantModules: {
        select: {
          isEnabled: true,
          enabledAt: true,
          module: {
            select: {
              id: true,
              code: true,
              name: true,
              description: true,
              status: true
            }
          }
        }
      },

      _count: {
        select: {
          memberships: true
        }
      }
    }
  });

  if (!tenant) {
    return null;
  }

  // Connect only to the database belonging to this company.
  const tenantDB = await getTenantDB(tenant.databaseName);

  // Retrieve employees from this company's tenant database.
  const employees = await tenantDB.employee.findMany({
    select: {
      id: true,
      employeeNumber: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      employmentStatus: true,
      status: true,
      dateOfJoining: true,
      createdAt: true,
      department: {
        select: {
          id: true,
          name: true
        }
      },
      designation: {
        select: {
          id: true,
          name: true
        }
      },
      branch: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  // Do not expose the internal tenant database name.
  const {
    databaseName: _databaseName,
    ...tenantDetails
  } = tenant;

  return {
    ...tenantDetails,
    employeeCount: employees.length,
    employees
  };
};

// ==========================================
// SUPER ADMIN — UPDATE COMPANY STATUS
// ==========================================

export const updateTenantStatus = async (
  tenantId: string,
  status: "active" | "suspended"
) => {
  const tenant = await prisma.tenant.findUnique({
    where: {
      id: tenantId
    },
    select: {
      id: true,
      status: true
    }
  });

  if (!tenant) {
    return null;
  }

  return prisma.tenant.update({
    where: {
      id: tenantId
    },
    data: {
      status
    },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      updatedAt: true
    }
  });
};

// ==========================================
// TENANT ADMIN — GET OWN COMPANY PROFILE
// ==========================================

export const getCompanyProfileByTenantId = async (
  tenantId: string
) => {
  return prisma.tenant.findUnique({
    where: {
      id: tenantId
    },
    select: {
      id: true,
      name: true,
      slug: true,
      businessType: true,
      industry: true,
      registrationNumber: true,
      taxId: true,
      companyEmail: true,
      companyPhone: true,
      website: true,
      description: true,
      logoUrl: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      state: true,
      postalCode: true,
      country: true,
      timezone: true,
      currency: true,
      employeeCountRange: true,
      status: true,
      createdAt: true,
      updatedAt: true,

      tenantModules: {
        select: {
          isEnabled: true,
          module: {
            select: {
              code: true,
              name: true,
              status: true
            }
          }
        }
      }
    }
  });
};

// ==========================================
// TENANT ADMIN — UPDATE OWN COMPANY PROFILE
// ==========================================

export const updateCompanyProfile = async (
  tenantId: string,
  data: UpdateCompanyProfileInput
) => {
  const existingTenant = await prisma.tenant.findUnique({
    where: {
      id: tenantId
    },
    select: {
      id: true
    }
  });

  if (!existingTenant) {
    return null;
  }

  return prisma.tenant.update({
    where: {
      id: tenantId
    },
    data: {
      ...(data.name !== undefined && {
        name: data.name
      }),

      ...(data.businessType !== undefined && {
        businessType: data.businessType
      }),

      ...(data.industry !== undefined && {
        industry: data.industry
      }),

      ...(data.registrationNumber !== undefined && {
        registrationNumber: data.registrationNumber
      }),

      ...(data.taxId !== undefined && {
        taxId: data.taxId
      }),

      ...(data.companyEmail !== undefined && {
        companyEmail: data.companyEmail
      }),

      ...(data.companyPhone !== undefined && {
        companyPhone: data.companyPhone
      }),

      ...(data.website !== undefined && {
        website: data.website
      }),

      ...(data.description !== undefined && {
        description: data.description
      }),

      ...(data.logoUrl !== undefined && {
        logoUrl: data.logoUrl
      }),

      ...(data.addressLine1 !== undefined && {
        addressLine1: data.addressLine1
      }),

      ...(data.addressLine2 !== undefined && {
        addressLine2: data.addressLine2
      }),

      ...(data.city !== undefined && {
        city: data.city
      }),

      ...(data.state !== undefined && {
        state: data.state
      }),

      ...(data.postalCode !== undefined && {
        postalCode: data.postalCode
      }),

      ...(data.country !== undefined && {
        country: data.country
      }),

      ...(data.timezone !== undefined && {
        timezone: data.timezone
      }),

      ...(data.currency !== undefined && {
        currency: data.currency
      }),

      ...(data.employeeCountRange !== undefined && {
        employeeCountRange: data.employeeCountRange
      })
    },
    select: {
      id: true,
      name: true,
      slug: true,
      businessType: true,
      industry: true,
      registrationNumber: true,
      taxId: true,
      companyEmail: true,
      companyPhone: true,
      website: true,
      description: true,
      logoUrl: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      state: true,
      postalCode: true,
      country: true,
      timezone: true,
      currency: true,
      employeeCountRange: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });
};


// ==========================================
// SUPER ADMIN — GET MODULE CATALOGUE
// ==========================================

export const getModuleCatalogue = async () => {
  return prisma.module.findMany({
    select: {
      id: true,
      code: true,
      name: true,
      description: true,
      status: true,
      sortOrder: true
    },
    orderBy: {
      sortOrder: "asc"
    }
  });
};

// ==========================================
// SUPER ADMIN — UPDATE COMPANY MODULE STATUS
// ==========================================

export const updateTenantModule = async (
  tenantId: string,
  moduleCode: string,
  isEnabled: boolean
) => {
  // Verify company exists.
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true }
  });

  if (!tenant) {
    return null;
  }

  // Verify module exists and is globally available.
  const module = await prisma.module.findUnique({
    where: { code: moduleCode },
    select: {
      id: true,
      code: true,
      name: true,
      status: true
    }
  });

  if (!module) {
    throw new Error("ERP module not found");
  }

  if (isEnabled && module.status !== "ACTIVE") {
    throw new Error(
      "Cannot enable this module because it is not globally active"
    );
  }

  // Update or create company module activation.
  const tenantModule = await prisma.tenantModule.upsert({
    where: {
      tenantId_moduleId: {
        tenantId,
        moduleId: module.id
      }
    },
    update: {
      isEnabled,
      enabledAt: isEnabled ? new Date() : null
    },
    create: {
      tenantId,
      moduleId: module.id,
      isEnabled,
      enabledAt: isEnabled ? new Date() : null
    }
  });

  return {
    company: tenant.name,
    module: {
      code: module.code,
      name: module.name,
      globalStatus: module.status
    },
    isEnabled: tenantModule.isEnabled,
    enabledAt: tenantModule.enabledAt
  };
};