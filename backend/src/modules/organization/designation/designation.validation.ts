
import { z } from "zod";

export const createDesignationSchema = z.object({
  name: z.string().trim().min(2).max(100),

  code: z.string().trim().min(2).max(20),

  departmentId: z.string().optional(),

  level: z.number().int().min(1).max(10).optional().default(1),

  description: z.string().trim().max(500).optional()
});

export const updateDesignationSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),

  code: z.string().trim().min(2).max(20).optional(),

  departmentId: z.string().nullable().optional(),

  level: z.number().int().min(1).max(10).optional(),

  description: z.string().trim().max(500).optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export type CreateDesignationInput =
  z.infer<typeof createDesignationSchema>;

export type UpdateDesignationInput =
  z.infer<typeof updateDesignationSchema>;
