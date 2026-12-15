
import { z } from "zod";

// LEAVE TYPE

export const createLeaveTypeSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(30)
    .transform((value) => value.toUpperCase()),
  description: z.string().trim().max(500).optional().nullable(),
  paid: z.boolean().default(true),
  daysPerYear: z.coerce.number().positive().max(365),
  carryForward: z.boolean().default(false)
});

export const updateLeaveTypeSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  paid: z.boolean().optional(),
  daysPerYear: z.coerce.number().positive().max(365).optional(),
  carryForward: z.boolean().optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

// LEAVE APPLICATION

export const createLeaveRequestSchema = z.object({
  leaveTypeId: z.string().min(1),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().trim().min(5).max(1000)
}).refine(
  (data) => data.endDate >= data.startDate,
  {
    message: "End date cannot be before start date",
    path: ["endDate"]
  }
);

// LEAVE REVIEW

export const reviewLeaveRequestSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  remarks: z.string().trim().max(1000).optional()
});

// LEAVE CANCELLATION

export const cancelLeaveRequestSchema = z.object({
  reason: z.string().trim().max(500).optional()
});

// LEAVE BALANCE

export const allocateLeaveBalanceSchema = z.object({
  employeeId: z.string().min(1),
  leaveTypeId: z.string().min(1),
  year: z.coerce.number().int().min(2000).max(2100),
  allocatedDays: z.coerce.number().min(0).max(365)
});

// TYPES

export type CreateLeaveTypeInput =
  z.infer<typeof createLeaveTypeSchema>;

export type UpdateLeaveTypeInput =
  z.infer<typeof updateLeaveTypeSchema>;

export type CreateLeaveRequestInput =
  z.infer<typeof createLeaveRequestSchema>;

export type ReviewLeaveRequestInput =
  z.infer<typeof reviewLeaveRequestSchema>;

export type CancelLeaveRequestInput =
  z.infer<typeof cancelLeaveRequestSchema>;

export type AllocateLeaveBalanceInput =
  z.infer<typeof allocateLeaveBalanceSchema>;
