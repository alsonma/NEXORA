
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";

interface AccessTokenPayload {
  userId: string;
  sessionType: "PLATFORM" | "TENANT";
  tenantId?: string;
  membershipId?: string;
  role?: string;
  platformRoleCode?: string;
}

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    sessionType: "PLATFORM" | "TENANT";
    tenantId?: string;
    membershipId?: string;
    role: string;
  };
}

export interface TenantAuthRequest extends AuthRequest {
  user: {
    userId: string;
    sessionType: "TENANT";
    tenantId: string;
    membershipId: string;
    role: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication token is required"
      });
      return;
    }

    const token = authorization.split(" ")[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
      return;
    }

    let decoded: string | jwt.JwtPayload;

    try {
      decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    } catch {
      res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token"
      });
      return;
    }

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string" ||
      (decoded.sessionType !== "PLATFORM" &&
        decoded.sessionType !== "TENANT")
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid token payload"
      });
      return;
    }

    const payload = decoded as AccessTokenPayload;

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId
      },
      select: {
        id: true,
        status: true,
        platformRoleCode: true
      }
    });

    if (!user || user.status !== "active") {
      res.status(403).json({
        success: false,
        message: "User account is inactive or unavailable"
      });
      return;
    }

    // PLATFORM SESSION
    if (payload.sessionType === "PLATFORM") {
      if (
        !user.platformRoleCode ||
        user.platformRoleCode !== "SUPER_ADMIN" ||
        payload.platformRoleCode !== user.platformRoleCode
      ) {
        res.status(403).json({
          success: false,
          message: "Platform access denied"
        });
        return;
      }

      req.user = {
        userId: user.id,
        sessionType: "PLATFORM",
        role: user.platformRoleCode
      };

      next();
      return;
    }

    // TENANT SESSION
    if (
      typeof payload.tenantId !== "string" ||
      typeof payload.membershipId !== "string"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid tenant token payload"
      });
      return;
    }

    const membership = await prisma.membership.findFirst({
      where: {
        id: payload.membershipId,
        userId: payload.userId,
        tenantId: payload.tenantId,
        status: "active"
      }
    });

    if (!membership) {
      res.status(403).json({
        success: false,
        message: "Your company membership is inactive or unavailable"
      });
      return;
    }

    // Check whether the company workspace is active.
    const tenant = await prisma.tenant.findUnique({
      where: {
        id: membership.tenantId
      },
      select: {
        status: true
      }
    });

    if (!tenant || tenant.status !== "active") {
      res.status(403).json({
        success: false,
        message: "This company workspace is suspended or unavailable"
      });
      return;
    }

    req.user = {
      userId: user.id,
      sessionType: "TENANT",
      tenantId: membership.tenantId,
      membershipId: membership.id,
      role: membership.roleCode
    };

    next();

  } catch (error) {
    next(error);
  }
};
