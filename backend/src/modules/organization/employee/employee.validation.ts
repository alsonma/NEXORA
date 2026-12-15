
import { z } from "zod";

const idSchema = z.string().min(1, "ID is required");

export const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(2).max(100),

  lastName: z.string().trim().min(1).max(100),

  email: z.string().trim().email().toLowerCase(),

  phone: z.string().trim().min(7).max(25),

  departmentId: idSchema,

  designationId: idSchema,

  branchId: idSchema.nullable().optional(),

  dateOfJoining: z.coerce.date(),

  employmentStatus: z.enum([
    "probation",
    "permanent",
    "contract",
    "intern"
  ]).optional().default("probation")
});

export const updateEmployeeSchema = z.object({
  firstName: z.string().trim().min(2).max(100).optional(),

  lastName: z.string().trim().min(1).max(100).optional(),

  email: z.string().trim().email().toLowerCase().optional(),

  phone: z.string().trim().min(7).max(25).optional(),

  departmentId: idSchema.optional(),

  designationId: idSchema.optional(),

  branchId: idSchema.nullable().optional(),

  dateOfJoining: z.coerce.date().optional(),

  employmentStatus: z.enum([
    "probation",
    "permanent",
    "contract",
    "intern"
  ]).optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export type CreateEmployeeInput =
  z.infer<typeof createEmployeeSchema>;

export type UpdateEmployeeInput =
  z.infer<typeof updateEmployeeSchema>;

export const updateMyProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(7, "Phone number must contain at least 7 characters")
    .max(20, "Phone number cannot exceed 20 characters")
}).strict();
