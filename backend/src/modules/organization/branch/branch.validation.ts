
import { z } from "zod";

export const createBranchSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  isHeadOffice: z.boolean().optional().default(false),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(25).optional(),
  email: z.string().trim().email().optional()
});

export const updateBranchSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  code: z.string().trim().min(2).max(20).optional(),
  isHeadOffice: z.boolean().optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(25).optional(),
  email: z.string().trim().email().optional()
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

export type CreateBranchInput =
  z.infer<typeof createBranchSchema>;

export type UpdateBranchInput =
  z.infer<typeof updateBranchSchema>;
