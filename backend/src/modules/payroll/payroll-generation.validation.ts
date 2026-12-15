
import { z } from "zod";

export const generatePayrollSchema = z
  .object({
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(2000).max(2100),
  })
  .strict();

export type GeneratePayrollInput = z.infer<
  typeof generatePayrollSchema
>;
