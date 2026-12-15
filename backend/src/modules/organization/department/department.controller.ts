
import { Response, NextFunction } from "express";
import type { TenantRequest } from "../../platform/tenant/tenant.middleware.js";

import {
    createDepartmentSchema,
    updateDepartmentSchema
} from "./department.validation.js";

import {
    createDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deactivateDepartment
} from "./department.service.js";

const getDepartmentId = (id: string | string[]): string => {
    return Array.isArray(id) ? id[0] : id;
};

// CREATE DEPARTMENT
export const createDepartmentController = async (
    req: TenantRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                success: false,
                message: "Tenant database connection is missing"
            });
        }

        const validation = createDepartmentSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid department data",
                errors: validation.error.flatten()
            });
        }

        const department = await createDepartment(
            req.tenantDB,
            validation.data
        );

        return res.status(201).json({
            success: true,
            message: "Department created successfully",
            data: department
        });
    } catch (error) {
        next(error);
    }
};

// GET ALL DEPARTMENTS
export const getAllDepartmentsController = async (
    req: TenantRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                success: false,
                message: "Tenant database connection is missing"
            });
        }

        const departments = await getAllDepartments(req.tenantDB);

        return res.status(200).json({
            success: true,
            count: departments.length,
            data: departments
        });
    } catch (error) {
        next(error);
    }
};

// GET DEPARTMENT BY ID
export const getDepartmentByIdController = async (
    req: TenantRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                success: false,
                message: "Tenant database connection is missing"
            });
        }

        const department = await getDepartmentById(
            req.tenantDB,
            getDepartmentId(req.params.id)
        );

        return res.status(200).json({
            success: true,
            data: department
        });
    } catch (error) {
        next(error);
    }
};

// UPDATE DEPARTMENT
export const updateDepartmentController = async (
    req: TenantRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                success: false,
                message: "Tenant database connection is missing"
            });
        }

        const validation = updateDepartmentSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid department data",
                errors: validation.error.flatten()
            });
        }

        const department = await updateDepartment(
            req.tenantDB,
            getDepartmentId(req.params.id),
            validation.data
        );

        return res.status(200).json({
            success: true,
            message: "Department updated successfully",
            data: department
        });
    } catch (error) {
        next(error);
    }
};

// DEACTIVATE DEPARTMENT
export const deactivateDepartmentController = async (
    req: TenantRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.tenantDB) {
            return res.status(500).json({
                success: false,
                message: "Tenant database connection is missing"
            });
        }

        const department = await deactivateDepartment(
            req.tenantDB,
            getDepartmentId(req.params.id)
        );

        return res.status(200).json({
            success: true,
            message: "Department deactivated successfully",
            data: department
        });
    } catch (error) {
        next(error);
    }
};
