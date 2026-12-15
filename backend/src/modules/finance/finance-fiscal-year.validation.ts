
import { z } from "zod";

export const createFinanceFiscalYearSchema = z.object({
  name: z.string().trim().min(1).max(100),

  startDate: z.coerce.date(),

  endDate: z.coerce.date()
}).refine(
  data => data.startDate < data.endDate,
  {
    message: "End date must be after start date",
    path: ["endDate"]
  }
);

export const updateFinanceFiscalYearStatusSchema = z.object({
  status: z.enum(["OPEN", "CLOSED"])
});

export type CreateFinanceFiscalYearInput = z.infer<
  typeof createFinanceFiscalYearSchema
>;

export type UpdateFinanceFiscalYearStatusInput = z.infer<
  typeof updateFinanceFiscalYearStatusSchema
>;
