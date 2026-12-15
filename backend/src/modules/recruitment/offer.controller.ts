
import type { Request, Response } from "express";

import {
  createJobOffer,
  getJobOffers,
  getJobOfferById,
  updateJobOffer,
  deleteJobOffer,
  OfferError
} from "./offer.service.js";

import {
  createOfferSchema,
  updateOfferSchema
} from "./offer.validation.js";

import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getOfferId = (id: string | string[]): string =>
  Array.isArray(id) ? id[0] : id;

// CREATE OFFER
export const createOfferController = async (
  req: Request,
  res: Response
) => {
  try {
    const db = (req as TenantRequest).tenantDB;
    const input = createOfferSchema.parse(req.body);

    const offer = await createJobOffer(db, input);

    return res.status(201).json({
      success: true,
      message: "Job offer created successfully",
      data: offer
    });
  } catch (error) {
    if (error instanceof OfferError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    if (error instanceof Error && "issues" in error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Create offer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create job offer"
    });
  }
};

// GET ALL OFFERS
export const getOffersController = async (
  req: Request,
  res: Response
) => {
  try {
    const db = (req as TenantRequest).tenantDB;

    const status = req.query.status;

    const validStatuses = [
      "DRAFT",
      "SENT",
      "ACCEPTED",
      "DECLINED",
      "EXPIRED"
    ] as const;

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !validStatuses.includes(status as typeof validStatuses[number]))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer status"
      });
    }

    const offers = await getJobOffers(db, {
      status: status as typeof validStatuses[number] | undefined
    });

    return res.status(200).json({
      success: true,
      message: "Job offers fetched successfully",
      data: offers
    });
  } catch (error) {
    console.error("Get offers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch job offers"
    });
  }
};

// GET OFFER BY ID
export const getOfferByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const db = (req as TenantRequest).tenantDB;
    const id = getOfferId(req.params.id);

    const offer = await getJobOfferById(db, id);

    return res.status(200).json({
      success: true,
      message: "Job offer fetched successfully",
      data: offer
    });
  } catch (error) {
    if (error instanceof OfferError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    console.error("Get offer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch job offer"
    });
  }
};

// UPDATE OFFER
export const updateOfferController = async (
  req: Request,
  res: Response
) => {
  try {
    const db = (req as TenantRequest).tenantDB;
    const id = getOfferId(req.params.id);
    const input = updateOfferSchema.parse(req.body);

    const offer = await updateJobOffer(db, id, input);

    return res.status(200).json({
      success: true,
      message: "Job offer updated successfully",
      data: offer
    });
  } catch (error) {
    if (error instanceof OfferError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    if (error instanceof Error && "issues" in error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Update offer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update job offer"
    });
  }
};

// DELETE OFFER
export const deleteOfferController = async (
  req: Request,
  res: Response
) => {
  try {
    const db = (req as TenantRequest).tenantDB;
    const id = getOfferId(req.params.id);

    await deleteJobOffer(db, id);

    return res.status(200).json({
      success: true,
      message: "Job offer deleted successfully"
    });
  } catch (error) {
    if (error instanceof OfferError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    console.error("Delete offer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete job offer"
    });
  }
};
