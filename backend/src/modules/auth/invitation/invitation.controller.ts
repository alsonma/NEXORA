
import {
  Request,
  Response,
  NextFunction
} from "express";

import {
  inviteEmployee,
  acceptInvitation
} from "./invitation.service.js";

import {
  inviteEmployeeSchema,
  acceptInvitationSchema
} from "./invitation.validation.js";

import type {
  TenantAuthRequest
} from "../auth.middleware.js";

// Create an employee invitation
export const inviteEmployeeController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = inviteEmployeeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation information",
        errors: validation.error.flatten()
      });
    }

    const authReq = req as TenantAuthRequest;

    if (!authReq.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const result = await inviteEmployee(
      validation.data,
      authReq.user.tenantId,
      authReq.user.userId
    );

    return res.status(201).json({
      success: true,
      message: "Employee invitation created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// Accept an employee invitation
export const acceptInvitationController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = acceptInvitationSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation information",
        errors: validation.error.flatten()
      });
    }

    const result = await acceptInvitation(validation.data);

    return res.status(200).json({
      success: true,
      message: "Invitation accepted successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
