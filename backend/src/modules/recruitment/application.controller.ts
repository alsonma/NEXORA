
import type { Response } from "express";
import type { TenantRequest } from "../platform/tenant/tenant.middleware.js";

import {
    createApplication,
    getApplications,
    updateApplicationStatus,
    ApplicationError
} from "./application.service.js";

import {
    createApplicationSchema,
    updateApplicationStatusSchema
} from "./application.validation.js";

// Create application
export const createApplicationController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                message: "Tenant database not connected"
            });
        }

        const input = createApplicationSchema.parse(req.body);

        const application = await createApplication(
            req.tenantDB,
            input
        );

        return res.status(201).json({
            message: "Application created successfully",
            data: application
        });
    } catch (error) {
        if (error instanceof ApplicationError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(400).json({
            message: "Failed to create application",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};

// Get all applications
export const getApplicationsController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                message: "Tenant database not connected"
            });
        }

        const status =
            typeof req.query.status === "string"
                ? req.query.status
                : undefined;

        const jobOpeningId =
            typeof req.query.jobOpeningId === "string"
                ? req.query.jobOpeningId
                : undefined;

        const applications = await getApplications(req.tenantDB, {
            status,
            jobOpeningId
        });

        return res.status(200).json({
            data: applications
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch applications",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};

// Update application status
export const updateApplicationStatusController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                message: "Tenant database not connected"
            });
        }

        const { id } = req.params;

        if (typeof id !== "string") {
            return res.status(400).json({
                message: "Invalid application ID"
            });
        }

        const input = updateApplicationStatusSchema.parse(req.body);

        const application = await updateApplicationStatus(
            req.tenantDB,
            id,
            input
        );

        return res.status(200).json({
            message: "Application status updated successfully",
            data: application
        });
    } catch (error) {
        if (error instanceof ApplicationError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(400).json({
            message: "Failed to update application",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};
