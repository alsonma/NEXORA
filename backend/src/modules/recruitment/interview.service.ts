
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  createInterviewSchema,
  updateInterviewSchema
} from "./interview.validation.js";

import type { z } from "zod";

type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;

export class InterviewError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "InterviewError";
    this.statusCode = statusCode;
  }
}

// CREATE INTERVIEW
export const createInterview = async (
  db: PrismaClient,
  input: CreateInterviewInput
) => {
  const application = await db.jobApplication.findUnique({
    where: { id: input.applicationId }
  });

  if (!application) {
    throw new InterviewError("Job application not found", 404);
  }

  if (input.interviewerEmployeeId) {
    const interviewer = await db.employee.findUnique({
      where: { id: input.interviewerEmployeeId }
    });

    if (!interviewer || interviewer.status !== "active") {
      throw new InterviewError("Active interviewer not found", 404);
    }
  }

  return db.interview.create({
    data: input,
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      },
      interviewer: true
    }
  });
};

// GET ALL INTERVIEWS
export const getInterviews = async (
  db: PrismaClient,
  filters?: {
    status?: "SCHEDULED" | "COMPLETED" | "CANCELLED";
    applicationId?: string;
    interviewerEmployeeId?: string;
  }
) => {
  return db.interview.findMany({
    where: {
      status: filters?.status,
      applicationId: filters?.applicationId,
      interviewerEmployeeId: filters?.interviewerEmployeeId
    },
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      },
      interviewer: true
    },
    orderBy: {
      scheduledAt: "asc"
    }
  });
};

// GET INTERVIEW BY ID
export const getInterviewById = async (
  db: PrismaClient,
  id: string
) => {
  const interview = await db.interview.findUnique({
    where: { id },
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      },
      interviewer: true
    }
  });

  if (!interview) {
    throw new InterviewError("Interview not found", 404);
  }

  return interview;
};

// UPDATE INTERVIEW
export const updateInterview = async (
  db: PrismaClient,
  id: string,
  input: UpdateInterviewInput
) => {
  const existingInterview = await db.interview.findUnique({
    where: { id }
  });

  if (!existingInterview) {
    throw new InterviewError("Interview not found", 404);
  }

  if (input.interviewerEmployeeId) {
    const interviewer = await db.employee.findUnique({
      where: { id: input.interviewerEmployeeId }
    });

    if (!interviewer || interviewer.status !== "active") {
      throw new InterviewError("Active interviewer not found", 404);
    }
  }

  return db.interview.update({
    where: { id },
    data: input,
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      },
      interviewer: true
    }
  });
};

// DELETE INTERVIEW
export const deleteInterview = async (
  db: PrismaClient,
  id: string
) => {
  const interview = await db.interview.findUnique({
    where: { id }
  });

  if (!interview) {
    throw new InterviewError("Interview not found", 404);
  }

  return db.interview.delete({
    where: { id }
  });
};
