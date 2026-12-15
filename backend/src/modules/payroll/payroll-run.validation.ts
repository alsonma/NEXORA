
import { z } from "zod";

export const updatePayrollRunStatusSchema = z.object({
  status: z.enum([
    "UNDER_REVIEW",
    "APPROVED",
    "PROCESSED",
  ]),
});
