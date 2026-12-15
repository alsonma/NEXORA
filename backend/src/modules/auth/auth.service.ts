
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import { Pool } from "pg";

import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { getTenantDB } from "../../config/tenantDB.js";

import { registerTenant } from "../platform/tenant/tenant.service.js";

import type {
  RegisterAdminInput,
  LoginInput,
  CreateEmployeeInvitationInput,
  AcceptEmployeeInvitationInput
} from "./auth.validation.js";

// Safely remove a provisioned tenant database.
const dropProvisionedTenantDatabase = async (
  databaseName: string
): Promise<void> => {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(databaseName)) {
    throw new Error("Invalid tenant database name");
  }

  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 1
  });

  try {
    await pool.query(
      `DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`
    );
  } finally {
    await pool.end();
  }
};

// Clean up a tenant if administrator registration fails.
const rollbackTenantRegistration = async (
  tenantId: string,
  databaseName: string
): Promise<void> => {
  try {
    await dropProvisionedTenantDatabase(databaseName);

    console.log(
      `Tenant database rollback completed: ${databaseName}`
    );
  } catch (error) {
    console.error(
      "Tenant database rollback failed:",
      error
    );
  }

  try {
    await prisma.tenant.delete({
      where: {
        id: tenantId
      }
    });

    console.log(
      `Tenant platform record rollback completed: ${tenantId}`
    );
  } catch (error) {
    console.error(
      "Tenant platform record rollback failed:",
      error
    );
  }
};

// Register the first administrator of a company.
export const registerAdmin = async (
  data: RegisterAdminInput
) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: data.email
    }
  });

  if (existingUser) {
    throw new Error("Email is already registered");
  }

  const passwordHash = await bcrypt.hash(
    data.password,
    12
  );

  // Create the company, its separate tenant database,
  // selected modules, and company-specific permissions.
  const tenant = await registerTenant({
    name: data.companyName,
    businessType: data.businessType,

    industry: data.industry,
    registrationNumber: data.registrationNumber,
    taxId: data.taxId,

    companyEmail: data.companyEmail,
    companyPhone: data.companyPhone,
    website: data.website,
    description: data.description,

    addressLine1: data.addressLine1,
    addressLine2: data.addressLine2,
    city: data.city,
    state: data.state,
    postalCode: data.postalCode,
    country: data.country,

    timezone: data.timezone,
    currency: data.currency,
    employeeCountRange: data.employeeCountRange,

    moduleCodes: data.moduleCodes
  });

  // Create administrator and membership atomically.
  let result: {
    user: {
      id: string;
      name: string;
      email: string;
    };
    membership: {
      id: string;
      roleCode: string;
    };
  };

  try {
    result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
          status: "active"
        }
      });

      const membership = await tx.membership.create({
        data: {
          userId: user.id,
          tenantId: tenant.id,
          roleCode: "ADMIN",
          status: "active"
        }
      });

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        },
        membership: {
          id: membership.id,
          roleCode: membership.roleCode
        }
      };
    });
  } catch (error) {
    console.error(
      "Administrator registration failed:",
      error
    );

    await rollbackTenantRegistration(
      tenant.id,
      tenant.databaseName
    );

    throw new Error(
      "Company administrator registration failed. The system attempted to clean up the provisioned company."
    );
  }

  // Issue a tenant session token after successful registration.
  const accessToken = jwt.sign(
    {
      userId: result.user.id,
      sessionType: "TENANT",
      tenantId: tenant.id,
      membershipId: result.membership.id,
      role: result.membership.roleCode
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: "1h"
    }
  );

  return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email
    },

    company: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      businessType: tenant.businessType,
      industry: tenant.industry
    },

    sessionType: "TENANT" as const,
    role: result.membership.roleCode,

    modules: data.moduleCodes,

    accessToken
  };
};

// Login an existing user (Platform Super Admin or Tenant user).
export const loginUser = async (
  data: LoginInput
) => {
  const user = await prisma.user.findUnique({
    where: {
      email: data.email
    }
  });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  if (user.status !== "active") {
    throw new Error("Your account is not active");
  }

  const passwordMatches = await bcrypt.compare(
    data.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("Invalid email or password");
  }

  // PLATFORM LOGIN: Only users assigned SUPER_ADMIN can use this path.
  if (!data.companySlug) {
    if (user.platformRoleCode !== "SUPER_ADMIN") {
      throw new Error("Platform access denied");
    }

    const accessToken = jwt.sign(
      {
        userId: user.id,
        sessionType: "PLATFORM",
        platformRoleCode: user.platformRoleCode
      },
      env.JWT_ACCESS_SECRET,
      {
        expiresIn: "1h"
      }
    );

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      sessionType: "PLATFORM" as const,
      role: user.platformRoleCode,
      accessToken
    };
  }

  // TENANT LOGIN: Admin, Employee and other tenant members.
  const companyInput = data.companySlug.trim();

  const normalizedSlug = companyInput
    .toLowerCase()
    .replace(/\s+/g, "-");

  const tenant = await prisma.tenant.findFirst({
    where: {
      status: "active",
      OR: [
        {
          slug: {
            equals: normalizedSlug,
            mode: "insensitive"
          }
        },
        {
          name: {
            equals: companyInput,
            mode: "insensitive"
          }
        }
      ]
    }
  });

  if (!tenant) {
    throw new Error("Company not found");
  }

  const membership = await prisma.membership.findUnique({
    where: {
      userId_tenantId: {
        userId: user.id,
        tenantId: tenant.id
      }
    }
  });

  if (!membership || membership.status !== "active") {
    throw new Error("You do not have access to this company");
  }

  const accessToken = jwt.sign(
    {
      userId: user.id,
      sessionType: "TENANT",
      tenantId: tenant.id,
      membershipId: membership.id,
      role: membership.roleCode
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: "1h"
    }
  );

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    },
    company: {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug
    },
    sessionType: "TENANT" as const,
    role: membership.roleCode,
    accessToken
  };
};

// Create an invitation for an employee.
export const createEmployeeInvitation = async (
  tenantId: string,
  invitedById: string,
  data: CreateEmployeeInvitationInput
) => {
  const tenant = await prisma.tenant.findUnique({
    where: {
      id: tenantId
    }
  });

  if (!tenant || tenant.status !== "active") {
    throw new Error("Company not found or inactive");
  }

  const tenantDB = await getTenantDB(tenant.databaseName);

  const employee = await tenantDB.employee.findUnique({
    where: {
      id: data.employeeId
    }
  });

  if (!employee || employee.status !== "active") {
    throw new Error("Active employee not found");
  }

  if (employee.userId) {
    throw new Error("Employee already has a login account");
  }

  const existingUser = await prisma.user.findUnique({
    where: {
      email: employee.email
    }
  });

  if (existingUser) {
    throw new Error(
      "This email already has an account. Use a different email or handle account linking separately."
    );
  }

  const existingInvitation = await prisma.invitation.findFirst({
    where: {
      email: employee.email,
      tenantId,
      status: "pending",
      expiresAt: {
        gt: new Date()
      }
    }
  });

  if (existingInvitation) {
    throw new Error("An active invitation already exists");
  }

  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const invitation = await prisma.invitation.create({
    data: {
      email: employee.email,
      tenantId,
      employeeId: employee.id,
      invitedById,
      roleCode: "EMPLOYEE",
      tokenHash,
      status: "pending",
      expiresAt: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      )
    }
  });

  return {
    invitationId: invitation.id,
    email: invitation.email,
    token,
    expiresAt: invitation.expiresAt
  };
};

// Accept an employee invitation and create the login account.
export const acceptEmployeeInvitation = async (
  data: AcceptEmployeeInvitationInput
) => {
  const tokenHash = createHash("sha256")
    .update(data.token)
    .digest("hex");

  const invitation = await prisma.invitation.findUnique({
    where: {
      tokenHash
    }
  });

  if (!invitation || invitation.status !== "pending") {
    throw new Error("Invalid or already used invitation");
  }

  if (invitation.expiresAt <= new Date()) {
    await prisma.invitation.update({
      where: {
        id: invitation.id
      },
      data: {
        status: "expired"
      }
    });

    throw new Error("Invitation has expired");
  }

  const tenant = await prisma.tenant.findUnique({
    where: {
      id: invitation.tenantId
    }
  });

  if (!tenant || tenant.status !== "active") {
    throw new Error("Company not found or inactive");
  }

  const tenantDB = await getTenantDB(tenant.databaseName);

  const employee = await tenantDB.employee.findUnique({
    where: {
      id: invitation.employeeId
    }
  });

  if (
    !employee ||
    employee.email !== invitation.email ||
    employee.status !== "active" ||
    employee.userId
  ) {
    throw new Error("Employee record is invalid or already linked");
  }

  const existingUser = await prisma.user.findUnique({
    where: {
      email: invitation.email
    }
  });

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(
    data.password,
    12
  );

  const userId = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: `${employee.firstName} ${employee.lastName}`,
        email: employee.email,
        passwordHash,
        status: "active"
      }
    });

    await tx.membership.create({
      data: {
        userId: user.id,
        tenantId: tenant.id,
        roleCode: "EMPLOYEE",
        status: "active"
      }
    });

    const linkedEmployee = await tenantDB.employee.updateMany({
      where: {
        id: employee.id,
        userId: null
      },
      data: {
        userId: user.id
      }
    });

    if (linkedEmployee.count !== 1) {
      throw new Error("Could not link employee account");
    }

    await tx.invitation.update({
      where: {
        id: invitation.id
      },
      data: {
        status: "accepted",
        acceptedAt: new Date()
      }
    });

    return user.id;
  }).catch(async (error) => {
    // Remove a possible dangling link if the platform transaction fails.
    await tenantDB.employee.updateMany({
      where: {
        id: employee.id,
        userId: {
          not: null
        }
      },
      data: {
        userId: null
      }
    });

    throw error;
  });

  return {
    success: true,
    message: "Employee account created successfully",
    userId,
    email: employee.email,
    companySlug: tenant.slug,
    role: "EMPLOYEE"
  };
};
