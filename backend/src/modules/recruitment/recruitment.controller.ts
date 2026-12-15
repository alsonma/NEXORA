
import type { Response } from "express";
import type { TenantRequest } from "../platform/tenant/tenant.middleware.js";

import {
    createJobOpening,
    getJobOpenings,
    getJobOpeningById,
    updateJobOpening,
    deleteJobOpening
} from "./recruitment.service.js";

import {
    createJobOpeningSchema,
    updateJobOpeningSchema
} from "./recruitment.validation.js";

export const createJobOpeningController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        const db = req.tenantDB;

        if (!db) {
            return res.status(500).json({
                message: "Tenant database connection not found"
            });
        }

        const parsed = createJobOpeningSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: parsed.error.flatten()
            });
        }

        const result = await createJobOpening(db, parsed.data);

        return res.status(201).json({
            message: "Job opening created successfully",
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Failed to create job opening"
        });
    }
};

export const getJobOpeningsController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        const db = req.tenantDB;

        if (!db) {
            return res.status(500).json({
                message: "Tenant database connection not found"
            });
        }

        const result = await getJobOpenings(db, {
            status: req.query.status as any,
            search: req.query.search as string,
            page: Number(req.query.page) || 1,
            limit: Number(req.query.limit) || 10
        });

        return res.status(200).json(result);
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch job openings"
        });
    }
};

export const getJobOpeningByIdController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        const db = req.tenantDB;
        const id = req.params.id;

        if (!db) {
            return res.status(500).json({
                message: "Tenant database connection not found"
            });
        }

        if (typeof id !== "string") {
            return res.status(400).json({
                message: "Invalid job opening ID"
            });
        }

        const result = await getJobOpeningById(db, id);

        return res.status(200).json({
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch job opening"
        });
    }
};

export const updateJobOpeningController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        const db = req.tenantDB;
        const id = req.params.id;

        if (!db) {
            return res.status(500).json({
                message: "Tenant database connection not found"
            });
        }

        if (typeof id !== "string") {
            return res.status(400).json({
                message: "Invalid job opening ID"
            });
        }

        const parsed = updateJobOpeningSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                message: "Validation failed",
                errors: parsed.error.flatten()
            });
        }

        const result = await updateJobOpening(db, id, parsed.data);

        return res.status(200).json({
            message: "Job opening updated successfully",
            data: result
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Failed to update job opening"
        });
    }
};

export const deleteJobOpeningController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        const db = req.tenantDB;
        const id = req.params.id;

        if (!db) {
            return res.status(500).json({
                message: "Tenant database connection not found"
            });
        }

        if (typeof id !== "string") {
            return res.status(400).json({
                message: "Invalid job opening ID"
            });
        }

        await deleteJobOpening(db, id);

        return res.status(200).json({
            message: "Job opening deleted successfully"
        });
    } catch (error: any) {
        return res.status(error.statusCode || 500).json({
            message: error.message || "Failed to delete job opening"
        });
    }
};
