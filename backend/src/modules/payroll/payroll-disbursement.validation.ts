
import { z } from "zod";

export const payrollDisbursementSchema = z.object({
  payrollItemId: z.string().trim().min(1, "Payroll item ID is required"),

  accountId: z.string().trim().min(1, "Payment account is required"),

  method: z.enum([
    "CASH",
    "BANK_TRANSFER",
    "CARD",
    "CHEQUE",
    "UPI",
    "OTHER",
  ]),

  paymentDate: z.coerce.date().optional(),

  notes: z.string().trim().max(1000).optional(),
});

export type PayrollDisbursementInput = z.infer<
  typeof payrollDisbursementSchema
>;
