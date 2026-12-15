
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  createOfferSchema,
  updateOfferSchema
} from "./offer.validation.js";

import type { z } from "zod";

type CreateOfferInput = z.infer<typeof createOfferSchema>;
type UpdateOfferInput = z.infer<typeof updateOfferSchema>;

export class OfferError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "OfferError";
    this.statusCode = statusCode;
  }
}

// CREATE JOB OFFER
export const createJobOffer = async (
  db: PrismaClient,
  input: CreateOfferInput
) => {
  const application = await db.jobApplication.findUnique({
    where: { id: input.applicationId },
    include: {
      offer: true
    }
  });

  if (!application) {
    throw new OfferError("Job application not found", 404);
  }

  if (application.offer) {
    throw new OfferError("An offer already exists for this application", 409);
  }

  if (
    application.status === "REJECTED" ||
    application.status === "WITHDRAWN"
  ) {
    throw new OfferError(
      "Cannot create an offer for a rejected or withdrawn application"
    );
  }

  return db.jobOffer.create({
    data: input,
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      }
    }
  });
};

// GET ALL JOB OFFERS
export const getJobOffers = async (
  db: PrismaClient,
  filters?: {
    status?: "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  }
) => {
  return db.jobOffer.findMany({
    where: {
      status: filters?.status
    },
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });
};

// GET JOB OFFER BY ID
export const getJobOfferById = async (
  db: PrismaClient,
  id: string
) => {
  const offer = await db.jobOffer.findUnique({
    where: { id },
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      }
    }
  });

  if (!offer) {
    throw new OfferError("Job offer not found", 404);
  }

  return offer;
};

// UPDATE JOB OFFER
export const updateJobOffer = async (
  db: PrismaClient,
  id: string,
  input: UpdateOfferInput
) => {
  const existingOffer = await db.jobOffer.findUnique({
    where: { id }
  });

  if (!existingOffer) {
    throw new OfferError("Job offer not found", 404);
  }

  return db.jobOffer.update({
    where: { id },
    data: input,
    include: {
      application: {
        include: {
          candidate: true,
          jobOpening: true
        }
      }
    }
  });
};

// DELETE JOB OFFER
export const deleteJobOffer = async (
  db: PrismaClient,
  id: string
) => {
  const existingOffer = await db.jobOffer.findUnique({
    where: { id }
  });

  if (!existingOffer) {
    throw new OfferError("Job offer not found", 404);
  }

  return db.jobOffer.delete({
    where: { id }
  });
};
