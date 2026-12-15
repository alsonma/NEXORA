
import type { Response } from "express";
import type { TenantRequest } from "../platform/tenant/tenant.middleware.js";

import {
    createCandidate,
    getCandidates,
    getCandidateById,
    updateCandidate,
    deleteCandidate,
    CandidateError
} from "./candidate.service.js";

import {
    createCandidateSchema,
    updateCandidateSchema
} from "./candidate.validation.js";

// Create candidate
export const createCandidateController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                message: "Tenant database not connected"
            });
        }

        const input = createCandidateSchema.parse(req.body);

        const candidate = await createCandidate(req.tenantDB, input);

        return res.status(201).json({
            message: "Candidate created successfully",
            data: candidate
        });
    } catch (error) {
        if (error instanceof CandidateError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(400).json({
            message: "Failed to create candidate",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};

// Get all candidates
export const getCandidatesController = async (
    req: TenantRequest,
    res: Response
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                message: "Tenant database not connected"
            });
        }

        const search =
            typeof req.query.search === "string"
                ? req.query.search
                : undefined;

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const result = await getCandidates(
            req.tenantDB,
            search,
            page,
            limit
        );

        return res.status(200).json(result);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch candidates",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};

// Get candidate by ID
export const getCandidateByIdController = async (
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
                message: "Invalid candidate ID"
            });
        }

        const candidate = await getCandidateById(req.tenantDB, id);

        return res.status(200).json({
            data: candidate
        });
    } catch (error) {
        if (error instanceof CandidateError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Failed to fetch candidate",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};

// Update candidate
export const updateCandidateController = async (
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
                message: "Invalid candidate ID"
            });
        }

        const input = updateCandidateSchema.parse(req.body);

        if (Object.keys(input).length === 0) {
            return res.status(400).json({
                message: "At least one field is required to update"
            });
        }

        const candidate = await updateCandidate(
            req.tenantDB,
            id,
            input
        );

        return res.status(200).json({
            message: "Candidate updated successfully",
            data: candidate
        });
    } catch (error) {
        if (error instanceof CandidateError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(400).json({
            message: "Failed to update candidate",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};

// Delete candidate
export const deleteCandidateController = async (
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
                message: "Invalid candidate ID"
            });
        }

        const result = await deleteCandidate(req.tenantDB, id);

        return res.status(200).json(result);
    } catch (error) {
        if (error instanceof CandidateError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Failed to delete candidate",
            error: error instanceof Error ? error.message : "Unknown error"
        });
    }
};
