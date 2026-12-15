
import type {
  Response,
  NextFunction
} from "express";

import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

import { prisma } from "../../../config/prisma.js";
import { getTenantDB } from "../../../config/tenantDB.js";

import type {
  AuthRequest
} from "../../auth/auth.middleware.js";

// Extend tenant-authenticated requests with the tenant Prisma client.
export interface TenantRequest extends AuthRequest {
  tenantDB?: PrismaClient;
}

// Identify and connect to the authenticated user's company.
export const attachTenantDB = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (
      !req.user ||
      req.user.sessionType !== "TENANT" ||
      !req.user.tenantId
    ) {
      res.status(403).json({
        success: false,
        message: "Valid tenant authentication is required"
      });
      return;
    }

    const tenantId = req.user.tenantId;

    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        status: "active"
      },
      select: {
        databaseName: true
      }
    });

    if (!tenant) {
      res.status(403).json({
        success: false,
        message: "Company not found or inactive"
      });
      return;
    }



const tenantClient = await getTenantDB(tenant.databaseName);

    req.tenantDB = tenantClient;

    next();
  } catch (error) {
    next(error);
  }
};
