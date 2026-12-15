
import type { Response, NextFunction } from "express";
import type { TenantRequest } from "../platform/tenant/tenant.middleware.js";

import {
  createLeaveTypeSchema,
  updateLeaveTypeSchema,
  createLeaveRequestSchema,
  reviewLeaveRequestSchema,
  allocateLeaveBalanceSchema
} from "./leave.validation.js";

import {
  LeaveError,
  createLeaveType,
  getLeaveTypes,
  updateLeaveType,
  deactivateLeaveType,
  allocateLeaveBalance,
  getMyLeaveBalances,
  applyForLeave,
  getMyLeaveRequests,
  getAllLeaveRequests,
  reviewLeaveRequest,
  cancelLeaveRequest
} from "./leave.service.js";

// =====================================
// REQUEST CONTEXT
// =====================================

const getContext = (req: TenantRequest) => {
  if (!req.tenantDB) {
    throw new LeaveError("Tenant database connection not found", 500);
  }

  if (!req.user) {
    throw new LeaveError("Authentication required", 401);
  }

  return {
    db: req.tenantDB,
    user: req.user
  };
};

// =====================================
// ROUTE PARAMETER HELPER
// =====================================

const getRouteId = (req: TenantRequest): string => {
  const id = req.params.id;

  if (typeof id !== "string" || !id) {
    throw new LeaveError("Invalid route ID", 400);
  }

  return id;
};

// =====================================
// LEAVE TYPE MANAGEMENT
// =====================================

export const createLeaveTypeController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db } = getContext(req);
    const parsed = createLeaveTypeSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten()
      });
    }

    const data = await createLeaveType(db, parsed.data);

    return res.status(201).json({
      success: true,
      message: "Leave type created successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getLeaveTypesController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db } = getContext(req);
    const includeInactive = req.query.includeInactive === "true";

    const data = await getLeaveTypes(db, includeInactive);

    return res.status(200).json({
      success: true,
      message: "Leave types fetched successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const updateLeaveTypeController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db } = getContext(req);
    const parsed = updateLeaveTypeSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten()
      });
    }

    const data = await updateLeaveType(
      db,
      getRouteId(req),
      parsed.data
    );

    return res.status(200).json({
      success: true,
      message: "Leave type updated successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateLeaveTypeController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db } = getContext(req);

    const data = await deactivateLeaveType(db, getRouteId(req));

    return res.status(200).json({
      success: true,
      message: "Leave type deactivated successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

// =====================================
// LEAVE BALANCES
// =====================================

export const allocateLeaveBalanceController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db } = getContext(req);
    const parsed = allocateLeaveBalanceSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten()
      });
    }

    const data = await allocateLeaveBalance(db, parsed.data);

    return res.status(200).json({
      success: true,
      message: "Leave balance allocated successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLeaveBalancesController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db, user } = getContext(req);

    const year = req.query.year
      ? Number(req.query.year)
      : undefined;

    if (year !== undefined && !Number.isInteger(year)) {
      return res.status(400).json({
        success: false,
        message: "Invalid year"
      });
    }

    const data = await getMyLeaveBalances(db, user.userId, year);

    return res.status(200).json({
      success: true,
      message: "Leave balances fetched successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

// =====================================
// LEAVE APPLICATION
// =====================================

export const applyForLeaveController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db, user } = getContext(req);
    const parsed = createLeaveRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten()
      });
    }

    const data = await applyForLeave(
      db,
      user.userId,
      parsed.data
    );

    return res.status(201).json({
      success: true,
      message: "Leave application submitted successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLeaveRequestsController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db, user } = getContext(req);

    const data = await getMyLeaveRequests(db, user.userId);

    return res.status(200).json({
      success: true,
      message: "Your leave requests fetched successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

export const getAllLeaveRequestsController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db } = getContext(req);

    const allowedStatuses = [
      "PENDING",
      "APPROVED",
      "REJECTED",
      "CANCELLED"
    ] as const;

    const status = req.query.status as string | undefined;

    if (
      status &&
      !allowedStatuses.includes(
        status as typeof allowedStatuses[number]
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave request status"
      });
    }

    const from = req.query.from
      ? new Date(String(req.query.from))
      : undefined;

    const to = req.query.to
      ? new Date(String(req.query.to))
      : undefined;

    if (
      (from && Number.isNaN(from.getTime())) ||
      (to && Number.isNaN(to.getTime()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date filter"
      });
    }

    const data = await getAllLeaveRequests(db, {
      status: status as
        | "PENDING"
        | "APPROVED"
        | "REJECTED"
        | "CANCELLED"
        | undefined,
      employeeId: req.query.employeeId
        ? String(req.query.employeeId)
        : undefined,
      from,
      to
    });

    return res.status(200).json({
      success: true,
      message: "Leave requests fetched successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};

// =====================================
// APPROVE / REJECT
// =====================================

export const reviewLeaveRequestController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db, user } = getContext(req);
    const parsed = reviewLeaveRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten()
      });
    }

    const data = await reviewLeaveRequest(
      db,
      getRouteId(req),
      user.userId,
      parsed.data
    );

    return res.status(200).json({
      success: true,
      message: `Leave request ${parsed.data.decision.toLowerCase()} successfully`,
      data
    });
  } catch (error) {
    next(error);
  }
};

// =====================================
// CANCEL LEAVE
// =====================================

export const cancelLeaveRequestController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { db, user } = getContext(req);

    const data = await cancelLeaveRequest(
      db,
      getRouteId(req),
      user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Leave request cancelled successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};
