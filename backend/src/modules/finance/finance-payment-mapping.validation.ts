
import { z } from "zod";

export const financePaymentMappingSchema = z.object({
  cashAccountId: z.string().trim().min(1, "Cash account is required"),

  bankTransferAccountId: z
    .string()
    .trim()
    .min(1, "Bank transfer account is required"),

  upiAccountId: z
    .string()
    .trim()
    .min(1, "UPI account is required"),

  chequeAccountId: z
    .string()
    .trim()
    .min(1, "Cheque account is required"),

  cardAccountId: z
    .string()
    .trim()
    .min(1, "Card account is required"),

  otherAccountId: z
    .string()
    .trim()
    .min(1, "Other payment account is required"),
});

export type FinancePaymentMappingInput = z.infer<
  typeof financePaymentMappingSchema
>;
