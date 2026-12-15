
import { z } from "zod";

const candidateObjectSchema = z.object({
    firstName: z.string().trim().min(2, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    email: z.string().trim().email("Valid email is required"),
    phone: z.string().trim().optional(),
    resumeStorageKey: z.string().trim().optional(),
    source: z.string().trim().optional(),
    currentCompany: z.string().trim().optional(),
    currentPosition: z.string().trim().optional()
});

export const createCandidateSchema = candidateObjectSchema;

export const updateCandidateSchema = candidateObjectSchema.partial();

export type CreateCandidateInput = z.infer<
    typeof createCandidateSchema
>;

export type UpdateCandidateInput = z.infer<
    typeof updateCandidateSchema
>;
