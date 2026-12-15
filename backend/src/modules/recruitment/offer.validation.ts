
import { z } from "zod";

export const createOfferSchema = z.object({
  applicationId: z.string().min(1, "Application is required"),

  proposedSalary: z.coerce
    .number()
    .positive("Proposed salary must be greater than zero"),

  currency: z.string().min(1).max(10).optional(),

  offerDate: z.coerce.date().optional(),

  joiningDate: z.coerce.date().optional(),

  expiryDate: z.coerce.date().optional(),

  remarks: z.string().max(2000).optional()
});

export const updateOfferSchema = z.object({
  proposedSalary: z.coerce
    .number()
    .positive("Proposed salary must be greater than zero")
    .optional(),

  currency: z.string().min(1).max(10).optional(),

  status: z.enum([
    "DRAFT",
    "SENT",
    "ACCEPTED",
    "DECLINED",
    "EXPIRED"
  ]).optional(),

  joiningDate: z.coerce.date().optional(),

  expiryDate: z.coerce.date().optional(),

  remarks: z.string().max(2000).nullable().optional()
});
