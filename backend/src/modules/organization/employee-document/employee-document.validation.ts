
import { z } from "zod";

export const createEmployeeDocumentSchema = z.object({
  employeeId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    "Invalid employee ID"
  ),

  documentType: z.enum([
    "RESUME",
    "IDENTITY",
    "EDUCATION",
    "EXPERIENCE",
    "OFFER_LETTER",
    "CONTRACT",
    "OTHER"
  ]),

  documentName: z.string()
    .trim()
    .min(2)
    .max(100),

  expiryDate: z.coerce.date().nullable().optional()
}).strict();

export const getEmployeeDocumentsSchema = z.object({
  employeeId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    "Invalid employee ID"
  )
});
