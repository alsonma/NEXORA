
import type {
  Response,
  NextFunction
} from "express";

import type {
  AuthRequest
} from "../../auth/auth.middleware.js";

import { prisma } from "../../../config/prisma.js";

import {
  getAllPlatformUsers,
  getPlatformUserById,
  updatePlatformUserStatus
} from "./user.service.js";

import {
  listPlatformUsersSchema,
  updatePlatformUserStatusSchema
} from "./user.validation.js";

// Get all platform users.
export const listPlatformUsers = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = listPlatformUsersSchema.safeParse(
      req.query
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid user filters",
        errors: validation.error.flatten()
      });
    }

    const result = await getAllPlatformUsers(
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Platform users retrieved successfully",
      data: result.users,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
};

// Get a single platform user.
export const getPlatformUserDetails = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.params.userId;

    if (typeof userId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const user = await getPlatformUserById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "User details retrieved successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Activate or block a platform user.
export const changePlatformUserStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.params.userId;

    if (typeof userId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const validation =
      updatePlatformUserStatusSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid user status",
        errors: validation.error.flatten()
      });
    }

    const status = validation.data.status;

    const existingUser = await getPlatformUserById(userId);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Platform administrator accounts cannot be changed here.
    if (existingUser.platformRoleCode !== null) {
      return res.status(403).json({
        success: false,
        message: "Platform administrator accounts cannot be modified through user management"
      });
    }

    const result = await updatePlatformUserStatus(
      userId,
      status
    );

    if (result.count === 0) {
      return res.status(409).json({
        success: false,
        message: "User status could not be updated"
      });
    }

    // Record the action in the platform audit log.
    await prisma.auditLog.create({
      data: {
        actorId: req.user?.userId,
        action: status === "blocked"
          ? "PLATFORM_USER_BLOCKED"
          : "PLATFORM_USER_ACTIVATED",
        entityType: "USER",
        entityId: userId,
        description: `Platform user ${existingUser.email} was ${status}`,
        metadata: {
          previousStatus: existingUser.status,
          newStatus: status
        },
        ipAddress: req.ip,
        userAgent:
          typeof req.headers["user-agent"] === "string"
            ? req.headers["user-agent"]
            : undefined
      }
    });

    return res.status(200).json({
      success: true,
      message: `User ${status === "active" ? "activated" : "blocked"} successfully`
    });
  } catch (error) {
    next(error);
  }
};
