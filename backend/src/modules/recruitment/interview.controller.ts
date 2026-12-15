
import type { Request, Response } from "express";

import {
    InterviewError,
    createInterview,
    getInterviews,
    getInterviewById,
    updateInterview,
    deleteInterview
} from "./interview.service.js";

import {
    createInterviewSchema,
    updateInterviewSchema
} from "./interview.validation.js";

import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

type TenantRequest = Request & {
    tenantDB: PrismaClient;
};

const getDB = (req: Request): PrismaClient => {
    const tenantReq = req as TenantRequest;

    if (!tenantReq.tenantDB) {
        throw new InterviewError(
            "Tenant database connection not found",
            500
        );
    }

    return tenantReq.tenantDB;
};

// CREATE INTERVIEW
export const createInterviewController = async (
    req: Request,
    res: Response
) => {
    try {
        const parsed = createInterviewSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: parsed.error.flatten()
            });
        }

        const result = await createInterview(getDB(req), parsed.data);

        return res.status(201).json({
            message: "Interview scheduled successfully",
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Unable to schedule interview"
        });
    }
};

const getInterviewId = (req: Request): string => {
    const id = req.params.id;

    if (Array.isArray(id)) {
        return id[0];
    }

    return id;
};

// GET ALL INTERVIEWS
export const getInterviewsController = async (
    req: Request,
    res: Response
) => {
    try {
        const result = await getInterviews(getDB(req), {
            status: req.query.status as any,
            applicationId: req.query.applicationId as string | undefined,
            interviewerEmployeeId: req.query.interviewerEmployeeId as string | undefined
        });

        return res.status(200).json({
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Unable to fetch interviews"
        });
    }
};

// GET INTERVIEW BY ID
export const getInterviewByIdController = async (
    req: Request,
    res: Response
) => {
    try {
        const result = await getInterviewById(
            getDB(req),
            getInterviewId(req)
        );

        return res.status(200).json({
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Unable to fetch interview"
        });
    }
};

// UPDATE INTERVIEW
export const updateInterviewController = async (
    req: Request,
    res: Response
) => {
    try {
        const parsed = updateInterviewSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: parsed.error.flatten()
            });
        }

        const result = await updateInterview(
            getDB(req),
            getInterviewId(req),
            parsed.data
        );

        return res.status(200).json({
            message: "Interview updated successfully",
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Unable to update interview"
        });
    }
};

// DELETE INTERVIEW
export const deleteInterviewController = async (
    req: Request,
    res: Response
) => {
    try {
        const result = await deleteInterview(
            getDB(req),
            getInterviewId(req)
        );

        return res.status(200).json({
            message: "Interview deleted successfully",
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Unable to delete interview"
        });
    }
};
