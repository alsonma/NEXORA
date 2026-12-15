
import { z } from "zod";

const accountTypes = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "INCOME",
  "EXPENSE"
] as const;

const accountCategories = [
  "CASH",
  "BANK",
  "RECEIVABLE",
  "OTHER"
] as const;

const accountStatuses = [
  "ACTIVE",
  "INACTIVE"
] as const;

export const createFinanceAccountSchema = z.object({
  code: z.string()
    .trim()
    .min(1)
    .max(30)
    .transform(value => value.toUpperCase()),

  name: z.string()
    .trim()
    .min(1)
    .max(150),

  description: z.string()
    .trim()
    .max(500)
    .nullable()
    .optional(),

  accountType: z.enum(accountTypes),

  accountCategory: z.enum(accountCategories).default("OTHER"),

  parentAccountId: z.string()
    .trim()
    .min(1)
    .nullable()
    .optional()
});

export const updateFinanceAccountSchema = z.object({
  code: z.string()
    .trim()
    .min(1)
    .max(30)
    .transform(value => value.toUpperCase())
    .optional(),

  name: z.string()
    .trim()
    .min(1)
    .max(150)
    .optional(),

  description: z.string()
    .trim()
    .max(500)
    .nullable()
    .optional(),

  accountType: z.enum(accountTypes).optional(),

  accountCategory: z.enum(accountCategories).optional(),

  status: z.enum(accountStatuses).optional(),

  parentAccountId: z.string()
    .trim()
    .min(1)
    .nullable()
    .optional()
}).refine(
  data => Object.keys(data).length > 0,
  { message: "At least one field must be provided" }
);

export const financeAccountListQuerySchema = z.object({
  search: z.string().trim().optional(),

  accountType: z.enum(accountTypes).optional(),

  accountCategory: z.enum(accountCategories).optional(),

  status: z.enum(accountStatuses).optional(),

  parentAccountId: z.string().trim().optional()
});

export type CreateFinanceAccountInput = z.infer<
  typeof createFinanceAccountSchema
>;

export type UpdateFinanceAccountInput = z.infer<
  typeof updateFinanceAccountSchema
>;

export type FinanceAccountListQuery = z.infer<
  typeof financeAccountListQuerySchema
>;
