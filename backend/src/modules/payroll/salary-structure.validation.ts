
import { z } from "zod";

const nonNegativeAmount = z.coerce.number().finite().min(0);

export const createSalaryStructureSchema = z
  .object({
    employeeId: z.string().trim().min(1, "Employee ID is required"),

    basicSalary: z.coerce
      .number()
      .finite()
      .positive("Basic salary must be greater than zero"),

    hra: nonNegativeAmount.default(0),
    transportAllowance: nonNegativeAmount.default(0),
    otherAllowances: nonNegativeAmount.default(0),

    pf: nonNegativeAmount.default(0),
    professionalTax: nonNegativeAmount.default(0),
    otherDeductions: nonNegativeAmount.default(0),

    currency: z.string().trim().length(3).default("INR"),

    effectiveFrom: z.coerce.date().optional(),
  })
  .strict();

export const updateSalaryStructureSchema = z
  .object({
    basicSalary: z.coerce.number().finite().positive().optional(),

    hra: nonNegativeAmount.optional(),
    transportAllowance: nonNegativeAmount.optional(),
    otherAllowances: nonNegativeAmount.optional(),

    pf: nonNegativeAmount.optional(),
    professionalTax: nonNegativeAmount.optional(),
    otherDeductions: nonNegativeAmount.optional(),

    currency: z.string().trim().length(3).optional(),

    effectiveFrom: z.coerce.date().optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const salaryStructureListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().optional(),
  })
  .strict();

export type CreateSalaryStructureInput = z.infer<
  typeof createSalaryStructureSchema
>;

export type UpdateSalaryStructureInput = z.infer<
  typeof updateSalaryStructureSchema
>;

export type SalaryStructureListQuery = z.infer<
  typeof salaryStructureListQuerySchema
>;
