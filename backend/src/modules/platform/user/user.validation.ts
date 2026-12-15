
import { z } from "zod";

export const listPlatformUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum([
    "active",
    "pending",
    "blocked"
  ]).optional()
});

export const updatePlatformUserStatusSchema = z.object({
  status: z.enum([
    "active",
    "blocked"
  ])
});

export type ListPlatformUsersInput =
  z.infer<typeof listPlatformUsersSchema>;

export type UpdatePlatformUserStatusInput =
  z.infer<typeof updatePlatformUserStatusSchema>;
