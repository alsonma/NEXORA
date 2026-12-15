
import { z } from "zod";

const financeTaxTypeSchema = z.enum([
  "GST",
  "VAT",
  "SALES_TAX",
  "SERVICE_TAX",
  "OTHER"
]);

export const createFinanceTaxSchema = z.object({
  code: z.string()
    .trim()
    .min(1)
    .max(50)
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

  taxType: financeTaxTypeSchema,

  rate: z.number()
    .finite()
    .min(0)
    .max(9999.9999),

  countryCode: z.string()
    .trim()
    .length(2)
    .transform(value => value.toUpperCase()),

  regionCode: z.string()
    .trim()
    .max(20)
    .nullable()
    .optional(),

  isCompound: z.boolean().default(false),

  isInclusive: z.boolean().default(false),

  isActive: z.boolean().default(true)
});

export const updateFinanceTaxSchema = z.object({
  code: z.string()
    .trim()
    .min(1)
    .max(50)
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

  taxType: financeTaxTypeSchema.optional(),

  rate: z.number()
    .finite()
    .min(0)
    .max(9999.9999)
    .optional(),

  countryCode: z.string()
    .trim()
    .length(2)
    .transform(value => value.toUpperCase())
    .optional(),

  regionCode: z.string()
    .trim()
    .max(20)
    .nullable()
    .optional(),

  isCompound: z.boolean().optional(),

  isInclusive: z.boolean().optional(),

  isActive: z.boolean().optional()
}).refine(
  data => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided"
  }
);

export type CreateFinanceTaxInput = z.infer<
  typeof createFinanceTaxSchema
>;

export type UpdateFinanceTaxInput = z.infer<
  typeof updateFinanceTaxSchema
>;
