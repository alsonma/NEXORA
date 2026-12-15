
import { z } from "zod";

export const createInterviewSchema = z.object({
  applicationId: z.string().min(1, "Application is required"),

  interviewerEmployeeId: z.string().optional().nullable(),

  scheduledAt: z.coerce.date(),

  durationMinutes: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .nullable(),

  interviewType: z.string().optional().nullable(),

  location: z.string().optional().nullable(),

  meetingLink: z.string().url().optional().or(z.literal("")).nullable()
});

export const updateInterviewSchema = z.object({
  interviewerEmployeeId: z.string().optional().nullable(),

  scheduledAt: z.coerce.date().optional(),

  durationMinutes: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .nullable(),

  interviewType: z.string().optional().nullable(),

  location: z.string().optional().nullable(),

  meetingLink: z.string().url().optional().or(z.literal("")).nullable(),

  status: z.enum([
    "SCHEDULED",
    "COMPLETED",
    "CANCELLED"
  ]).optional(),

  feedback: z.string().optional().nullable(),

  rating: z.coerce
    .number()
    .int()
    .min(1)
    .max(5)
    .optional()
    .nullable()
});
