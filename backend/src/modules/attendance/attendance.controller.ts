
import type { Response, NextFunction } from "express";
import type { TenantRequest } from "../platform/tenant/tenant.middleware.js";

import {
  attendanceDateRangeSchema,
  manualAttendanceSchema,
  updateAttendancePolicySchema,
  updateAttendanceSchema
} from "./attendance.validation.js";

import {
  AttendanceError,
  createManualAttendance,
  employeeCheckIn,
  employeeCheckOut,
  endEmployeeBreak,
  getAttendanceDashboard,
  getAttendancePolicy,
  getAttendanceRecords,
  getAttendanceReportSummary,
  getMyAttendance,
  startEmployeeBreak,
  updateAttendancePolicy,
  updateAttendanceRecord
} from "./attendance.service.js";

const getContext = (req: TenantRequest) => {
  if (!req.tenantDB) {
    throw new AttendanceError("Tenant database connection is missing", 500);
  }

  if (!req.user) {
    throw new AttendanceError("Authentication required", 401);
  }

  return {
    connection: req.tenantDB,
    user: req.user
  };
};

const getParam = (value: string | string[] | undefined): string => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0] ?? "";
  return "";
};

const sendError = (error: unknown, next: NextFunction) => {
  next(error);
};

export const checkInController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const attendance = await employeeCheckIn(
      connection,
      user.userId
    );

    return res.status(201).json({
      success: true,
      message: "Checked in successfully",
      data: attendance
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const checkOutController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const attendance = await employeeCheckOut(
      connection,
      user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Checked out successfully",
      data: attendance
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const startBreakController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const attendance = await startEmployeeBreak(
      connection,
      user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Break started successfully",
      data: attendance
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const endBreakController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const attendance = await endEmployeeBreak(
      connection,
      user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Break ended successfully",
      data: attendance
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const getMyAttendanceController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const validation = attendanceDateRangeSchema.safeParse({
      from: req.query.from,
      to: req.query.to
    });

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid date range",
        errors: validation.error.flatten()
      });
    }

    const data = await getMyAttendance(
      connection,
      user.userId,
      validation.data.from,
      validation.data.to
    );

    return res.status(200).json({
      success: true,
      count: data.length,
      data
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const getAttendanceRecordsController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection } = getContext(req);

    const page =
      typeof req.query.page === "string"
        ? Number(req.query.page)
        : 1;

    const limit =
      typeof req.query.limit === "string"
        ? Number(req.query.limit)
        : 20;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Page must be positive and limit must be between 1 and 100"
      });
    }

    const statusValue =
      typeof req.query.status === "string"
        ? req.query.status
        : undefined;

    const allowedStatuses = [
      "PRESENT",
      "LATE",
      "HALF_DAY",
      "ABSENT"
    ];

    if (statusValue && !allowedStatuses.includes(statusValue)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance status"
      });
    }

    const date =
      typeof req.query.date === "string"
        ? req.query.date
        : undefined;

    const from =
      typeof req.query.from === "string"
        ? req.query.from
        : undefined;

    const to =
      typeof req.query.to === "string"
        ? req.query.to
        : undefined;

    const employeeId =
      typeof req.query.employeeId === "string"
        ? req.query.employeeId
        : undefined;

    const result = await getAttendanceRecords(connection, {
      page,
      limit,
      date,
      from,
      to,
      employeeId,
      status: statusValue as
        | "PRESENT"
        | "LATE"
        | "HALF_DAY"
        | "ABSENT"
        | undefined
    });

    return res.status(200).json({
      success: true,
      data: result.records,
      pagination: result.pagination
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const createManualAttendanceController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const validation = manualAttendanceSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid manual attendance data",
        errors: validation.error.flatten()
      });
    }

    const attendance = await createManualAttendance(
      connection,
      user.userId,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Attendance recorded successfully",
      data: attendance
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const updateAttendanceController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection, user } = getContext(req);

    const validation = updateAttendanceSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance update",
        errors: validation.error.flatten()
      });
    }

    const attendance = await updateAttendanceRecord(
      connection,
      user.userId,
      getParam(req.params.id),
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Attendance updated successfully",
      data: attendance
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const getAttendanceDashboardController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection } = getContext(req);

    const date =
      typeof req.query.date === "string"
        ? req.query.date
        : undefined;

    const data = await getAttendanceDashboard(
      connection,
      date
    );

    return res.status(200).json({
      success: true,
      message: "Attendance dashboard retrieved successfully",
      data
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const getAttendanceReportSummaryController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection } = getContext(req);

    const validation = attendanceDateRangeSchema.safeParse({
      from: req.query.from,
      to: req.query.to
    });

    if (
      !validation.success ||
      !validation.data.from ||
      !validation.data.to
    ) {
      return res.status(400).json({
        success: false,
        message: "Both from and to dates are required in YYYY-MM-DD format",
        errors: validation.success
          ? undefined
          : validation.error.flatten()
      });
    }

    const data = await getAttendanceReportSummary(
      connection,
      validation.data.from,
      validation.data.to
    );

    return res.status(200).json({
      success: true,
      message: "Attendance report retrieved successfully",
      data
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const getAttendancePolicyController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection } = getContext(req);

    const policy = await getAttendancePolicy(connection);

    return res.status(200).json({
      success: true,
      data: policy
    });
  } catch (error) {
    return sendError(error, next);
  }
};

export const updateAttendancePolicyController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { connection } = getContext(req);

    const validation = updateAttendancePolicySchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance policy",
        errors: validation.error.flatten()
      });
    }

    const policy = await updateAttendancePolicy(
      connection,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Attendance policy updated successfully",
      data: policy
    });
  } catch (error) {
    return sendError(error, next);
  }
};
