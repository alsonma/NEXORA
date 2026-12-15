
import { z } from "zod";

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  description: z.string().trim().max(500).optional()
});

export const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  code: z.string().trim().min(2).max(20).optional(),
  description: z.string().trim().max(500).optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export type CreateDepartmentInput =
  z.infer<typeof createDepartmentSchema>;

export type UpdateDepartmentInput =
  z.infer<typeof updateDepartmentSchema>;
