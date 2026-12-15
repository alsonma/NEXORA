
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
    CreateJobOpeningInput,
    UpdateJobOpeningInput
} from "./recruitment.validation.js";

export class RecruitmentError extends Error {
    constructor(
        message: string,
        public statusCode = 400
    ) {
        super(message);
        this.name = "RecruitmentError";
    }
}

// Create a job opening
export const createJobOpening = async (
    db: PrismaClient,
    input: CreateJobOpeningInput
) => {
    if (input.closingDate && input.openingDate &&
        input.closingDate < input.openingDate) {
        throw new RecruitmentError(
            "Closing date cannot be before opening date"
        );
    }

    if (input.departmentId) {
        const department = await db.department.findUnique({
            where: { id: input.departmentId }
        });

        if (!department) {
            throw new RecruitmentError("Department not found", 404);
        }
    }

    const existing = await db.jobOpening.findUnique({
        where: { code: input.code }
    });

    if (existing) {
        throw new RecruitmentError("Job code already exists", 409);
    }

    return db.jobOpening.create({
        data: {
            ...input,
            salaryMin: input.salaryMin,
            salaryMax: input.salaryMax
        }
    });
};

// Get all job openings
export const getJobOpenings = async (
    db: PrismaClient,
    filters?: {
        status?: "DRAFT" | "OPEN" | "ON_HOLD" | "CLOSED";
        search?: string;
        page?: number;
        limit?: number;
    }
) => {
    const page = Math.max(1, filters?.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters?.limit ?? 10));

    const where = {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.search && {
            OR: [
                { title: { contains: filters.search, mode: "insensitive" as const } },
                { code: { contains: filters.search, mode: "insensitive" as const } }
            ]
        })
    };

    const [data, total] = await db.$transaction([
        db.jobOpening.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
            include: {
                _count: {
                    select: { applications: true }
                }
            }
        }),
        db.jobOpening.count({ where })
    ]);

    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
};

// Get one job opening
export const getJobOpeningById = async (
    db: PrismaClient,
    id: string
) => {
    const job = await db.jobOpening.findUnique({
        where: { id },
        include: {
            _count: {
                select: { applications: true }
            }
        }
    });

    if (!job) {
        throw new RecruitmentError("Job opening not found", 404);
    }

    return job;
};

// Update a job opening
export const updateJobOpening = async (
    db: PrismaClient,
    id: string,
    input: UpdateJobOpeningInput
) => {
    const existing = await db.jobOpening.findUnique({
        where: { id }
    });

    if (!existing) {
        throw new RecruitmentError("Job opening not found", 404);
    }

    if (input.code && input.code !== existing.code) {
        const duplicate = await db.jobOpening.findUnique({
            where: { code: input.code }
        });

        if (duplicate) {
            throw new RecruitmentError("Job code already exists", 409);
        }
    }

    if (input.departmentId) {
        const department = await db.department.findUnique({
            where: { id: input.departmentId }
        });

        if (!department) {
            throw new RecruitmentError("Department not found", 404);
        }
    }

    const openingDate = input.openingDate ?? existing.openingDate;
    const closingDate = input.closingDate ?? existing.closingDate;

    if (openingDate && closingDate && closingDate < openingDate) {
        throw new RecruitmentError(
            "Closing date cannot be before opening date"
        );
    }

    return db.jobOpening.update({
        where: { id },
        data: input
    });
};

// Delete a job opening
export const deleteJobOpening = async (
    db: PrismaClient,
    id: string
) => {
    const existing = await db.jobOpening.findUnique({
        where: { id },
        include: {
            _count: {
                select: { applications: true }
            }
        }
    });

    if (!existing) {
        throw new RecruitmentError("Job opening not found", 404);
    }

    if (existing._count.applications > 0) {
        throw new RecruitmentError(
            "Cannot delete a job opening that has applications"
        );
    }

    return db.jobOpening.delete({
        where: { id }
    });
};
