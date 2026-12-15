
import { z } from "zod";

const paymentDirectionSchema = z.enum([
  "RECEIPT",
  "PAYMENT"
]);

const paymentMethodSchema = z.enum([
  "CASH",
  "BANK_TRANSFER",
  "CARD",
  "CHEQUE",
  "UPI",
  "OTHER"
]);

export const createFinancePaymentSchema = z.object({
  direction: paymentDirectionSchema,

  method: paymentMethodSchema,

  paymentDate: z.coerce.date(),

  amount: z.number().positive(),

  currency: z
    .string()
    .trim()
    .length(3)
    .transform(value => value.toUpperCase())
    .optional(),

  exchangeRate: z.number().positive().optional(),

  accountId: z.string().trim().min(1),

  counterpartyName: z.string().trim().max(200).optional(),

  reference: z.string().trim().max(150).optional(),

  notes: z.string().trim().max(1000).optional()
});

export const completeFinancePaymentSchema = z.object({
  counterpartyAccountId: z.string().trim().min(1)
});

export const financePaymentQuerySchema = z.object({
  direction: paymentDirectionSchema.optional(),

  method: paymentMethodSchema.optional(),

  status: z.enum([
    "PENDING",
    "COMPLETED",
    "FAILED",
    "CANCELLED"
  ]).optional(),

  search: z.string().trim().optional(),

  startDate: z.coerce.date().optional(),

  endDate: z.coerce.date().optional()
}).refine(
  data =>
    !data.startDate ||
    !data.endDate ||
    data.endDate >= data.startDate,
  {
    message: "End date must be on or after start date",
    path: ["endDate"]
  }
);

export type CreateFinancePaymentInput =
  z.infer<typeof createFinancePaymentSchema>;

export type CompleteFinancePaymentInput =
  z.infer<typeof completeFinancePaymentSchema>;

export type FinancePaymentQuery =
  z.infer<typeof financePaymentQuerySchema>;
