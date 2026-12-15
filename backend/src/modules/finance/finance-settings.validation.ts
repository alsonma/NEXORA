
import { z } from "zod";

export const updateFinanceSettingsSchema = z.object({
  countryCode: z.string().trim().length(2)
    .transform(value => value.toUpperCase()),

  countryName: z.string().trim().min(1).max(100),

  baseCurrency: z.string().trim().length(3)
    .transform(value => value.toUpperCase()),

  currencySymbol: z.string().trim().min(1).max(10),

  fiscalYearStartMonth: z.number().int().min(1).max(12),

  fiscalYearStartDay: z.number().int().min(1).max(31),

  taxRegistrationNumber: z.string().trim().max(100).nullable().optional(),

  taxRegistrationType: z.string().trim().max(50).nullable().optional(),

  taxEnabled: z.boolean()
}).superRefine((data, context) => {
  const lastDay = new Date(
    2000,
    data.fiscalYearStartMonth,
    0
  ).getDate();

  if (data.fiscalYearStartDay > lastDay) {
    context.addIssue({
      code: "custom",
      path: ["fiscalYearStartDay"],
      message: "Invalid fiscal year start date"
    });
  }
});

export type UpdateFinanceSettingsInput = z.infer<
  typeof updateFinanceSettingsSchema
>;
