
import { z } from "zod";

const jobOpeningObjectSchema = z.object({
    title: z.string().trim().min(2, "Job title is required"),
    code: z.string().trim().min(2, "Job code is required"),
    description: z.string().optional(),
    requirements: z.string().optional(),
    departmentId: z.string().optional(),
    employmentType: z.string().optional(),
    vacancies: z.coerce.number().int().min(1).default(1),
    location: z.string().optional(),
    salaryMin: z.coerce.number().nonnegative().optional(),
    salaryMax: z.coerce.number().nonnegative().optional(),
    openingDate: z.coerce.date().optional(),
    closingDate: z.coerce.date().optional()
});

export const createJobOpeningSchema =
    jobOpeningObjectSchema.refine(
        (data) =>
            data.salaryMin === undefined ||
            data.salaryMax === undefined ||
            data.salaryMax >= data.salaryMin,
        {
            message: "Maximum salary must be greater than or equal to minimum salary",
            path: ["salaryMax"]
        }
    );

export const updateJobOpeningSchema =
    jobOpeningObjectSchema.partial().extend({
        status: z.enum(["DRAFT", "OPEN", "ON_HOLD", "CLOSED"]).optional()
    }).refine(
        (data) =>
            data.salaryMin === undefined ||
            data.salaryMax === undefined ||
            data.salaryMax >= data.salaryMin,
        {
            message: "Maximum salary must be greater than or equal to minimum salary",
            path: ["salaryMax"]
        }
    );

export const jobOpeningStatusSchema = z.object({
    status: z.enum(["DRAFT", "OPEN", "ON_HOLD", "CLOSED"])
});

export type CreateJobOpeningInput = z.infer<typeof createJobOpeningSchema>;
export type UpdateJobOpeningInput = z.infer<typeof updateJobOpeningSchema>;
