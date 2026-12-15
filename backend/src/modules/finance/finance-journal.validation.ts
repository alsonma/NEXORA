
import { z } from "zod";

const journalLineSchema = z.object({
  accountId: z.string().trim().min(1),

  description: z.string().trim().max(500).nullable().optional(),

  debit: z.number().finite().min(0).default(0),

  credit: z.number().finite().min(0).default(0)
}).refine(
  line =>
    (line.debit > 0 && line.credit === 0) ||
    (line.credit > 0 && line.debit === 0),
  {
    message: "A journal line must have either a debit or a credit, not both",
    path: ["debit"]
  }
);

const currencySchema = z.string()
  .trim()
  .length(3)
  .transform(value => value.toUpperCase());

const exchangeRateSchema = z.number()
  .finite()
  .positive();

export const createFinanceJournalSchema = z.object({
  entryDate: z.coerce.date(),

  description: z.string().trim().max(1000).nullable().optional(),

  reference: z.string().trim().max(150).nullable().optional(),

  // If omitted, the service uses FinanceSettings.baseCurrency.
  currency: currencySchema.optional(),

  // Required by the service when the transaction currency
  // differs from the tenant's base currency.
  exchangeRate: exchangeRateSchema.optional(),

  fiscalYearId: z.string().trim().min(1),

  lines: z.array(journalLineSchema).min(2)
}).superRefine((data, context) => {
  const totalDebit = data.lines.reduce(
    (total, line) => total + line.debit,
    0
  );

  const totalCredit = data.lines.reduce(
    (total, line) => total + line.credit,
    0
  );

  if (Math.round(totalDebit * 100) !== Math.round(totalCredit * 100)) {
    context.addIssue({
      code: "custom",
      path: ["lines"],
      message: "Total debit must equal total credit"
    });
  }
});

export const updateFinanceJournalSchema = z.object({
  entryDate: z.coerce.date().optional(),

  description: z.string().trim().max(1000).nullable().optional(),

  reference: z.string().trim().max(150).nullable().optional(),

  currency: currencySchema.optional(),

  exchangeRate: exchangeRateSchema.optional(),

  fiscalYearId: z.string().trim().min(1).optional(),

  lines: z.array(journalLineSchema).min(2).optional()
}).refine(
  data => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided"
  }
).superRefine((data, context) => {
  if (!data.lines) return;

  const totalDebit = data.lines.reduce(
    (total, line) => total + line.debit,
    0
  );

  const totalCredit = data.lines.reduce(
    (total, line) => total + line.credit,
    0
  );

  if (Math.round(totalDebit * 100) !== Math.round(totalCredit * 100)) {
    context.addIssue({
      code: "custom",
      path: ["lines"],
      message: "Total debit must equal total credit"
    });
  }
});

// Reverse a posted journal entry.
export const reverseFinanceJournalSchema = z.object({
  reversalDate: z.coerce.date(),

  reversalFiscalYearId: z.string().trim().min(1)
});

export type CreateFinanceJournalInput = z.infer<
  typeof createFinanceJournalSchema
>;

export type UpdateFinanceJournalInput = z.infer<
  typeof updateFinanceJournalSchema
>;

export type ReverseFinanceJournalInput = z.infer<
  typeof reverseFinanceJournalSchema
>;
