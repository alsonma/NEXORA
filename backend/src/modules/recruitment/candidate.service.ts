
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
    CreateCandidateInput,
    UpdateCandidateInput
} from "./candidate.validation.js";

export class CandidateError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "CandidateError";
        this.statusCode = statusCode;
    }
}

// Create candidate
export const createCandidate = async (
    db: PrismaClient,
    input: CreateCandidateInput
) => {
    const existingCandidate = await db.candidate.findFirst({
        where: {
            email: {
                equals: input.email,
                mode: "insensitive"
            }
        }
    });

    if (existingCandidate) {
        throw new CandidateError(
            "A candidate with this email already exists",
            409
        );
    }

    return db.candidate.create({
        data: {
            ...input,
            email: input.email.toLowerCase()
        }
    });
};

// Get all candidates
export const getCandidates = async (
    db: PrismaClient,
    search?: string,
    page = 1,
    limit = 10
) => {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const where = search
        ? {
            OR: [
                {
                    firstName: {
                        contains: search,
                        mode: "insensitive" as const
                    }
                },
                {
                    lastName: {
                        contains: search,
                        mode: "insensitive" as const
                    }
                },
                {
                    email: {
                        contains: search,
                        mode: "insensitive" as const
                    }
                },
                {
                    phone: {
                        contains: search,
                        mode: "insensitive" as const
                    }
                }
            ]
        }
        : {};

    const [data, total] = await Promise.all([
        db.candidate.findMany({
            where,
            include: {
                _count: {
                    select: {
                        applications: true
                    }
                }
            },
            orderBy: {
                createdAt: "desc"
            },
            skip: (safePage - 1) * safeLimit,
            take: safeLimit
        }),
        db.candidate.count({ where })
    ]);

    return {
        data,
        pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit)
        }
    };
};

// Get candidate by ID
export const getCandidateById = async (
    db: PrismaClient,
    id: string
) => {
    const candidate = await db.candidate.findUnique({
        where: { id },
        include: {
            applications: {
                include: {
                    jobOpening: true
                },
                orderBy: {
                    appliedAt: "desc"
                }
            }
        }
    });

    if (!candidate) {
        throw new CandidateError("Candidate not found", 404);
    }

    return candidate;
};

// Update candidate
export const updateCandidate = async (
    db: PrismaClient,
    id: string,
    input: UpdateCandidateInput
) => {
    const candidate = await db.candidate.findUnique({
        where: { id }
    });

    if (!candidate) {
        throw new CandidateError("Candidate not found", 404);
    }

    if (input.email) {
        const existingCandidate = await db.candidate.findFirst({
            where: {
                email: {
                    equals: input.email,
                    mode: "insensitive"
                },
                id: {
                    not: id
                }
            }
        });

        if (existingCandidate) {
            throw new CandidateError(
                "Another candidate with this email already exists",
                409
            );
        }
    }

    return db.candidate.update({
        where: { id },
        data: {
            ...input,
            ...(input.email
                ? { email: input.email.toLowerCase() }
                : {})
        }
    });
};

// Delete candidate
export const deleteCandidate = async (
    db: PrismaClient,
    id: string
) => {
    const candidate = await db.candidate.findUnique({
        where: { id },
        include: {
            _count: {
                select: {
                    applications: true
                }
            }
        }
    });

    if (!candidate) {
        throw new CandidateError("Candidate not found", 404);
    }

    if (candidate._count.applications > 0) {
        throw new CandidateError(
            "Cannot delete candidate because application records exist",
            409
        );
    }

    await db.candidate.delete({
        where: { id }
    });

    return {
        message: "Candidate deleted successfully"
    };
};
