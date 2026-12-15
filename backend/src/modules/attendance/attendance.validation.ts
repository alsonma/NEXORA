
import { z } from "zod";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const dateSchema = z.string()
  .regex(datePattern, "Date must use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date");

// ==========================================
// ATTENDANCE DATE RANGE
// ==========================================

export const attendanceDateRangeSchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional()
}).strict().refine(
  (data) => !data.from || !data.to || data.from <= data.to,
  {
    message: "'from' must be before or equal to 'to'",
    path: ["to"]
  }
);

// ==========================================
// MANUAL ATTENDANCE
// ==========================================

export const manualAttendanceSchema = z.object({
  employeeId: z.string().regex(
    objectIdPattern,
    "Invalid employee ID"
  ),

  date: dateSchema,

  checkInTime: z.string()
    .regex(timePattern, "Use HH:mm format")
    .optional(),

  checkOutTime: z.string()
    .regex(timePattern, "Use HH:mm format")
    .optional(),

  status: z.enum([
    "PRESENT",
    "LATE",
    "HALF_DAY",
    "ABSENT"
  ]).optional(),

  remarks: z.string()
    .trim()
    .max(500)
    .optional()
}).strict().refine(
  (data) => !data.checkOutTime || Boolean(data.checkInTime),
  {
    message: "Check-in time is required when check-out time is provided",
    path: ["checkInTime"]
  }
).refine(
  (data) =>
    !data.checkInTime ||
    !data.checkOutTime ||
    data.checkOutTime > data.checkInTime,
  {
    message: "Check-out time must be later than check-in time",
    path: ["checkOutTime"]
  }
);

// ==========================================
// UPDATE ATTENDANCE
// ==========================================

export const updateAttendanceSchema = z.object({
  checkInAt: z.coerce.date().nullable().optional(),

  checkOutAt: z.coerce.date().nullable().optional(),

  status: z.enum([
    "PRESENT",
    "LATE",
    "HALF_DAY",
    "ABSENT"
  ]).optional(),

  remarks: z.string()
    .trim()
    .max(500)
    .nullable()
    .optional()
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field is required"
  }
).refine(
  (data) =>
    data.checkInAt === undefined ||
    data.checkOutAt === undefined ||
    data.checkInAt === null ||
    data.checkOutAt === null ||
    data.checkOutAt > data.checkInAt,
  {
    message: "Check-out must be later than check-in",
    path: ["checkOutAt"]
  }
);

// ==========================================
// UPDATE ATTENDANCE POLICY
// ==========================================

export const updateAttendancePolicySchema = z.object({
  timezone: z.string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  workStartTime: z.string()
    .regex(timePattern, "Use HH:mm format")
    .optional(),

  workEndTime: z.string()
    .regex(timePattern, "Use HH:mm format")
    .optional(),

  lateGraceMinutes: z.number()
    .int()
    .min(0)
    .max(180)
    .optional(),

  halfDayMinimumMinutes: z.number()
    .int()
    .min(0)
    .max(1439)
    .optional(),

  fullDayMinimumMinutes: z.number()
    .int()
    .min(1)
    .max(1440)
    .optional(),

  allowEmployeeCheckIn: z.boolean().optional(),

  allowEmployeeCheckOut: z.boolean().optional()
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one policy field is required"
  }
).refine(
  (data) =>
    !data.workStartTime ||
    !data.workEndTime ||
    data.workEndTime > data.workStartTime,
  {
    message: "Work end time must be later than work start time",
    path: ["workEndTime"]
  }
).refine(
  (data) =>
    data.halfDayMinimumMinutes === undefined ||
    data.fullDayMinimumMinutes === undefined ||
    data.halfDayMinimumMinutes < data.fullDayMinimumMinutes,
  {
    message: "Half-day minimum must be less than full-day minimum",
    path: ["halfDayMinimumMinutes"]
  }
);
