
import { z } from "zod";

export const payrollAccountMappingSchema = z.object({
  salaryExpenseAccountId: z.string().trim().min(1),
  allowancesExpenseAccountId: z.string().trim().min(1),
  salaryPayableAccountId: z.string().trim().min(1),
  pfPayableAccountId: z.string().trim().min(1),
  professionalTaxPayableAccountId: z.string().trim().min(1),
  otherDeductionsPayableAccountId: z.string().trim().min(1),
}).refine(
  (data) =>
    data.salaryExpenseAccountId !==
    data.allowancesExpenseAccountId,
  {
    message:
      "Salary Expense and Allowances Expense must use different accounts",
    path: ["allowancesExpenseAccountId"],
  }
);

export type PayrollAccountMappingInput = z.infer<
  typeof payrollAccountMappingSchema
>;
