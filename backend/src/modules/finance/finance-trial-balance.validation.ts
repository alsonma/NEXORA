
import { z } from "zod";

export const financeTrialBalanceSchema = z.object({
  asOfDate: z.coerce.date()
});

export type FinanceTrialBalanceInput = z.infer<
  typeof financeTrialBalanceSchema
>;
