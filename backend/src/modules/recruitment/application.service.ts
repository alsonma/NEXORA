
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
    CreateApplicationInput,
    UpdateApplicationStatusInput
} from "./application.validation.js";

export class ApplicationError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "ApplicationError";
        this.statusCode = statusCode;
    }
}

// Create application
export const createApplication = async (
    db: PrismaClient,
    input: CreateApplicationInput
) => {
    const candidate = await db.candidate.findUnique({
        where: { id: input.candidateId }
    });

    if (!candidate) {
        throw new ApplicationError("Candidate not found", 404);
    }

    const jobOpening = await db.jobOpening.findUnique({
        where: { id: input.jobOpeningId }
    });

    if (!jobOpening) {
        throw new ApplicationError("Job opening not found", 404);
    }

    if (jobOpening.status !== "OPEN") {
        throw new ApplicationError(
            "Applications can only be created for open job openings",
            400
        );
    }

    const existingApplication = await db.jobApplication.findUnique({
        where: {
            candidateId_jobOpeningId: {
                candidateId: input.candidateId,
                jobOpeningId: input.jobOpeningId
            }
        }
    });

    if (existingApplication) {
        throw new ApplicationError(
            "This candidate has already applied for this job",
            409
        );
    }

    return db.jobApplication.create({
        data: {
            candidateId: input.candidateId,
            jobOpeningId: input.jobOpeningId,
            notes: input.notes
        },
        include: {
            candidate: true,
            jobOpening: true
        }
    });
};

// Get all applications
export const getApplications = async (
    db: PrismaClient,
    filters?: {
        status?: string;
        jobOpeningId?: string;
    }
) => {
    return db.jobApplication.findMany({
        where: {
            ...(filters?.status ? { status: filters.status as any } : {}),
            ...(filters?.jobOpeningId
                ? { jobOpeningId: filters.jobOpeningId }
                : {})
        },
        include: {
            candidate: true,
            jobOpening: true,
            interviews: true,
            offer: true
        },
        orderBy: {
            appliedAt: "desc"
        }
    });
};

// Update application status
export const updateApplicationStatus = async (
    db: PrismaClient,
    id: string,
    input: UpdateApplicationStatusInput
) => {
    const application = await db.jobApplication.findUnique({
        where: { id }
    });

    if (!application) {
        throw new ApplicationError("Application not found", 404);
    }

    return db.jobApplication.update({
        where: { id },
        data: {
            status: input.status,
            ...(input.notes !== undefined ? { notes: input.notes } : {})
        },
        include: {
            candidate: true,
            jobOpening: true
        }
    });
};
