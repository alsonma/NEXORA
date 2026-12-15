
import {
  createHash,
  createHmac,
  randomBytes
} from "node:crypto";

import bcrypt from "bcryptjs";

import { prisma } from "../../../config/prisma.js";
import { getTenantDB } from "../../../config/tenantDB.js";

import type {
  InviteEmployeeInput,
  AcceptInvitationInput
} from "./invitation.validation.js";

const EMPLOYEE_ROLE = "EMPLOYEE";

const INVITATION_EXPIRY_HOURS = 24;

// Hash invitation token before storing it.
const hashToken = (token: string): string => {
  return createHash("sha256")
    .update(token)
    .digest("hex");
};

// Generate a repeatable token without storing plaintext tokens.
const generateInvitationToken = (
  invitationId: string,
  expiresAt: Date
): string => {
  const secret =
    process.env.INVITATION_TOKEN_SECRET ||
    process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      "Invitation token secret is not configured"
    );
  }

  return createHmac("sha256", secret)
    .update(
      `${invitationId}:${expiresAt.toISOString()}`
    )
    .digest("hex");
};

// Calculate invitation expiry.
const getInvitationExpiry = (): Date => {
  return new Date(
    Date.now() +
    INVITATION_EXPIRY_HOURS * 60 * 60 * 1000
  );
};

// Resolve an active tenant and its database connection.
const getActiveTenantConnection = async (
  tenantId: string
) => {
  const tenant = await prisma.tenant.findFirst({
    where: {
      id: tenantId,
      status: "active"
    },
    select: {
      id: true,
      name: true,
      slug: true,
      databaseName: true
    }
  });

  if (!tenant) {
    throw new Error("Tenant not found or inactive");
  }

  const tenantDB = await getTenantDB(
    tenant.databaseName
  );

  return {
    tenant,
    tenantDB
  };
};

// Admin invites an existing employee.
export const inviteEmployee = async (
  data: InviteEmployeeInput,
  tenantId: string,
  adminUserId: string
) => {
  if (process.env.NODE_ENV !== "development") {
    throw new Error(
      "Invitation email delivery is not configured"
    );
  }

  const { tenantDB } =
    await getActiveTenantConnection(tenantId);

  // Find the employee.
  const employee = await tenantDB.employee.findFirst({
    where: {
      id: data.employeeId,
      status: "active"
    }
  });

  if (!employee) {
    throw new Error("Active employee not found");
  }

  const employeeEmail = employee.email.toLowerCase();

  // Check whether employee already has an account.
  if (employee.userId) {
    throw new Error(
      "This employee already has a linked user account"
    );
  }

  // Check existing platform user.
  const existingUser = await prisma.user.findUnique({
    where: {
      email: employeeEmail
    },
    select: {
      id: true,
      status: true
    }
  });

  if (existingUser) {
    if (existingUser.status === "blocked") {
      throw new Error(
        "This user account is blocked"
      );
    }

    const existingMembership =
      await prisma.membership.findUnique({
        where: {
          userId_tenantId: {
            userId: existingUser.id,
            tenantId
          }
        }
      });

    if (existingMembership?.status === "active") {
      throw new Error(
        "This employee already belongs to your company"
      );
    }
  }

  const now = new Date();

  /*
   * STEP 1:
   * Find an existing invitation for this employee.
   */
  const existingInvitation =
    await prisma.invitation.findFirst({
      where: {
        employeeId: employee.id,
        tenantId
      },
      orderBy: {
        createdAt: "desc"
      }
    });

  /*
   * STEP 2:
   * Do not generate another invitation if accepted.
   */
  if (existingInvitation?.status === "accepted") {
    throw new Error(
      "This employee has already accepted the invitation"
    );
  }

  /*
   * STEP 3:
   * Reuse an existing valid invitation.
   */
  if (
    existingInvitation &&
    existingInvitation.status === "pending" &&
    existingInvitation.expiresAt.getTime() > now.getTime()
  ) {
    const invitationToken = generateInvitationToken(
      existingInvitation.id,
      existingInvitation.expiresAt
    );

    const expectedTokenHash = hashToken(
      invitationToken
    );

    /*
     * Existing invitations created using the previous
     * random-token implementation cannot have their
     * original plaintext token recovered.
     *
     * Migrate such an invitation to the new token
     * strategy and give it a fresh 24-hour expiry.
     */
    if (
      existingInvitation.tokenHash !== expectedTokenHash
    ) {
      const expiresAt = getInvitationExpiry();

      const newToken = generateInvitationToken(
        existingInvitation.id,
        expiresAt
      );

      const updatedInvitation =
        await prisma.invitation.update({
          where: {
            id: existingInvitation.id
          },
          data: {
            tokenHash: hashToken(newToken),
            expiresAt,
            invitedById: adminUserId,
            roleCode: EMPLOYEE_ROLE
          }
        });

      return {
        invitationId: updatedInvitation.id,
        employeeId: employee.id,
        email: updatedInvitation.email,
        roleCode: EMPLOYEE_ROLE,
        expiresAt: updatedInvitation.expiresAt,
        developmentOnlyInvitationToken: newToken,
        reused: false
      };
    }

    // Return the exact same token and expiry.
    return {
      invitationId: existingInvitation.id,
      employeeId: employee.id,
      email: existingInvitation.email,
      roleCode: EMPLOYEE_ROLE,
      expiresAt: existingInvitation.expiresAt,
      developmentOnlyInvitationToken: invitationToken,
      reused: true
    };
  }

  /*
   * STEP 4:
   * Generate a new invitation after expiry.
   */
  const expiresAt = getInvitationExpiry();

  if (existingInvitation) {
    /*
     * Reuse the existing database record.
     * Updating tokenHash immediately invalidates
     * the previous invitation link.
     */
    const invitationToken = generateInvitationToken(
      existingInvitation.id,
      expiresAt
    );

    const updatedInvitation =
      await prisma.invitation.update({
        where: {
          id: existingInvitation.id
        },
        data: {
          email: employeeEmail,
          invitedById: adminUserId,
          roleCode: EMPLOYEE_ROLE,
          tokenHash: hashToken(invitationToken),
          status: "pending",
          expiresAt,
          acceptedAt: null
        }
      });

    return {
      invitationId: updatedInvitation.id,
      employeeId: employee.id,
      email: updatedInvitation.email,
      roleCode: EMPLOYEE_ROLE,
      expiresAt: updatedInvitation.expiresAt,
      developmentOnlyInvitationToken: invitationToken,
      reused: false
    };
  }

  /*
   * STEP 5:
   * First invitation for this employee.
   *
   * Create the invitation and generate its token
   * using the new invitation ID.
   */
  const createdInvitation = await prisma.$transaction(
    async (tx) => {
      // Temporary hash until the invitation ID is available.
      const temporaryHash = hashToken(
        randomBytes(32).toString("hex")
      );

      const created = await tx.invitation.create({
        data: {
          email: employeeEmail,
          tenantId,
          employeeId: employee.id,
          invitedById: adminUserId,
          roleCode: EMPLOYEE_ROLE,
          tokenHash: temporaryHash,
          status: "pending",
          expiresAt
        }
      });

      const invitationToken = generateInvitationToken(
        created.id,
        expiresAt
      );

      const updated = await tx.invitation.update({
        where: {
          id: created.id
        },
        data: {
          tokenHash: hashToken(invitationToken)
        }
      });

      return {
        invitation: updated,
        invitationToken
      };
    }
  );

  return {
    invitationId: createdInvitation.invitation.id,
    employeeId: employee.id,
    email: createdInvitation.invitation.email,
    roleCode: EMPLOYEE_ROLE,
    expiresAt: createdInvitation.invitation.expiresAt,
    developmentOnlyInvitationToken:
      createdInvitation.invitationToken,
    reused: false
  };
};

// Employee accepts an invitation.
export const acceptInvitation = async (
  data: AcceptInvitationInput
) => {
  const tokenHash = hashToken(data.token);

  const invitation = await prisma.invitation.findUnique({
    where: {
      tokenHash
    }
  });

  if (!invitation) {
    throw new Error("Invalid invitation token");
  }

  if (invitation.status !== "pending") {
    throw new Error(
      "This invitation is no longer active"
    );
  }

  if (invitation.expiresAt.getTime() <= Date.now()) {
    await prisma.invitation.updateMany({
      where: {
        id: invitation.id,
        status: "pending"
      },
      data: {
        status: "expired"
      }
    });

    throw new Error("Invitation has expired");
  }

  const { tenant, tenantDB } =
    await getActiveTenantConnection(
      invitation.tenantId
    );

  const employee = await tenantDB.employee.findFirst({
    where: {
      id: invitation.employeeId,
      email: invitation.email,
      status: "active"
    }
  });

  if (!employee) {
    throw new Error(
      "The employee profile for this invitation was not found or is inactive"
    );
  }

  const existingUser = await prisma.user.findUnique({
    where: {
      email: invitation.email
    },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      status: true
    }
  });

  if (existingUser) {
    if (existingUser.status === "blocked") {
      throw new Error(
        "This user account is blocked"
      );
    }

    const passwordMatches = await bcrypt.compare(
      data.password,
      existingUser.passwordHash
    );

    if (!passwordMatches) {
      throw new Error("Incorrect account password");
    }
  }

  if (
    employee.userId &&
    employee.userId !== existingUser?.id
  ) {
    throw new Error(
      "This employee is already linked to another user account"
    );
  }

  const now = new Date();

  const passwordHash = existingUser
    ? undefined
    : await bcrypt.hash(data.password, 12);

  /*
   * STEP 1:
   * Create or find the platform user and prepare
   * a pending membership.
   */
  const user = await prisma.$transaction(
    async (tx) => {
      const currentUser = await tx.user.findUnique({
        where: {
          email: invitation.email
        },
        select: {
          id: true,
          name: true,
          email: true,
          status: true
        }
      });

      let platformUser;

      if (currentUser) {
        if (currentUser.status === "blocked") {
          throw new Error(
            "This user account is blocked"
          );
        }

        if (
          employee.userId &&
          employee.userId !== currentUser.id
        ) {
          throw new Error(
            "This employee is already linked to another user account"
          );
        }

        platformUser = currentUser;
      } else {
        if (!passwordHash) {
          throw new Error(
            "Unable to prepare the employee account"
          );
        }

        platformUser = await tx.user.create({
          data: {
            name:
              data.name?.trim() ||
              `${employee.firstName} ${employee.lastName}`,
            email: invitation.email,
            passwordHash,
            phone: employee.phone,
            status: "pending"
          },
          select: {
            id: true,
            name: true,
            email: true,
            status: true
          }
        });
      }

      // Synchronize employee phone with platform user.
      await tx.user.update({
        where: {
          id: platformUser.id
        },
        data: {
          phone: employee.phone
        }
      });

      await tx.membership.upsert({
        where: {
          userId_tenantId: {
            userId: platformUser.id,
            tenantId: invitation.tenantId
          }
        },
        create: {
          userId: platformUser.id,
          tenantId: invitation.tenantId,
          roleCode: EMPLOYEE_ROLE,
          status: "pending"
        },
        update: {
          roleCode: EMPLOYEE_ROLE,
          status: "pending"
        }
      });

      return platformUser;
    }
  );

  /*
   * STEP 2:
   * Link the tenant employee to the platform user.
   */
  if (!employee.userId) {
    const employeeUpdate =
      await tenantDB.employee.updateMany({
        where: {
          id: employee.id,
          status: "active",
          userId: null
        },
        data: {
          userId: user.id
        }
      });

    if (employeeUpdate.count !== 1) {
      const latestEmployee =
        await tenantDB.employee.findUnique({
          where: {
            id: employee.id
          },
          select: {
            userId: true
          }
        });

      if (latestEmployee?.userId !== user.id) {
        throw new Error(
          "Unable to link the employee account. Please retry the invitation."
        );
      }
    }
  }

  /*
   * STEP 3:
   * Activate the platform account, membership
   * and invitation.
   */
  const result = await prisma.$transaction(
    async (tx) => {
      const claimedInvitation =
        await tx.invitation.updateMany({
          where: {
            id: invitation.id,
            status: "pending",
            expiresAt: {
              gt: now
            }
          },
          data: {
            status: "accepted",
            acceptedAt: now
          }
        });

      if (claimedInvitation.count !== 1) {
        throw new Error(
          "This invitation is no longer active or has already been accepted"
        );
      }

      const activatedUser = await tx.user.update({
        where: {
          id: user.id
        },
        data: {
          status: "active"
        },
        select: {
          id: true,
          name: true,
          email: true
        }
      });

      await tx.membership.update({
        where: {
          userId_tenantId: {
            userId: user.id,
            tenantId: invitation.tenantId
          }
        },
        data: {
          roleCode: EMPLOYEE_ROLE,
          status: "active"
        }
      });

      return activatedUser;
    }
  );

  return {
    user: {
      id: result.id,
      name: result.name,
      email: result.email
    },
    employee: {
      id: employee.id,
      employeeNumber: employee.employeeNumber
    },
    companyId: invitation.tenantId,
    companySlug: tenant.slug,
    role: EMPLOYEE_ROLE
  };
};
