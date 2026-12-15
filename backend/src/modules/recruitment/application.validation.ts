
import { z } from "zod";

export const createApplicationSchema = z.object({
    candidateId: z.string().min(1, "Candidate is required"),
    jobOpeningId: z.string().min(1, "Job opening is required"),
    notes: z.string().trim().optional()
});

export const updateApplicationStatusSchema = z.object({
    status: z.enum([
        "APPLIED",
        "SCREENING",
        "SHORTLISTED",
        "INTERVIEW",
        "OFFERED",
        "HIRED",
        "REJECTED",
        "WITHDRAWN"
    ]),
    notes: z.string().trim().optional()
});

export type CreateApplicationInput = z.infer<
    typeof createApplicationSchema
>;

export type UpdateApplicationStatusInput = z.infer<
    typeof updateApplicationStatusSchema
>;
