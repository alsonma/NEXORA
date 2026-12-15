import {
  createEmployeeInvitation,
  acceptEmployeeInvitation
} from "./auth.service.js";

import {
  createEmployeeInvitationSchema,
  acceptEmployeeInvitationSchema
} from "./auth.validation.js";
import {
  Request,
  Response,
  NextFunction
} from "express";

import {
  registerAdmin,
  loginUser
} from "./auth.service.js";

import {
  registerAdminSchema,
  loginSchema
} from "./auth.validation.js";


// COMPANY ADMIN REGISTRATION
export const registerAdminController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {

  try {

    // Validate registration information
    const validation = registerAdminSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration information",
        errors: validation.error.flatten()
      });
    }

    // Call registration service
    const result = await registerAdmin(
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Company and administrator registered successfully",
      data: result
    });

  } catch (error) {
    next(error);
  }
};


// USER LOGIN
export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {

  try {

    // Validate login information
    const validation = loginSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login information",
        errors: validation.error.flatten()
      });
    }

    // Call login service
    const result = await loginUser(
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });

  } catch (error) {
    next(error);
  }
};
// ADMIN INVITES AN EMPLOYEE
export const createEmployeeInvitationController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createEmployeeInvitationSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation information",
        errors: validation.error.flatten()
      });
    }

    const authUser = (
      req as Request & {
        user?: {
          userId: string;
          tenantId: string;
        };
      }
    ).user;

    if (!authUser) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const result = await createEmployeeInvitation(
      authUser.tenantId,
      authUser.userId,
      validation.data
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


// EMPLOYEE ACCEPTS INVITATION
export const acceptEmployeeInvitationController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = acceptEmployeeInvitationSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation information",
        errors: validation.error.flatten()
      });
    }

    const result = await acceptEmployeeInvitation(
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Employee account created successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};