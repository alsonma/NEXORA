
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
    createFinancePaymentSchema,
    completeFinancePaymentSchema,
    financePaymentQuerySchema
} from "./finance-payment.validation.js";

import {
    FinancePaymentError,
    createFinancePayment,
    getFinancePayments,
    getFinancePaymentById,
    completeFinancePayment,
    cancelFinancePayment,
    failFinancePayment
} from "./finance-payment.service.js";

type TenantRequest = Request & {
    tenantDB: PrismaClient;
    user?: {
        userId: string;
    };
};

const getTenantDB = (req: Request): PrismaClient => {
    return (req as TenantRequest).tenantDB;
};

const getUserId = (req: Request): string => {
    const userId = (req as TenantRequest).user?.userId;

    if (!userId) {
        throw new FinancePaymentError(
            "Authenticated user ID not found",
            401
        );
    }

    return userId;
};

// Get all payments.
export const getFinancePaymentsController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = financePaymentQuerySchema.safeParse({
            direction: req.query.direction,
            method: req.query.method,
            status: req.query.status,
            search: req.query.search,
            startDate: req.query.startDate,
            endDate: req.query.endDate
        });

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment filters",
                errors: validation.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const payments = await getFinancePayments(
            getTenantDB(req),
            validation.data
        );

        return res.status(200).json({
            success: true,
            message: "Finance payments retrieved successfully",
            data: payments
        });
    } catch (error) {
        next(error);
    }
};

// Get payment by ID.
export const getFinancePaymentByIdController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const payment = await getFinancePaymentById(
            getTenantDB(req),
            req.params.paymentId as string
        );

        return res.status(200).json({
            success: true,
            message: "Finance payment retrieved successfully",
            data: payment
        });
    } catch (error) {
        next(error);
    }
};

// Create a pending payment.
export const createFinancePaymentController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = createFinancePaymentSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid finance payment",
                errors: validation.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const payment = await createFinancePayment(
            getTenantDB(req),
            validation.data,
            getUserId(req)
        );

        return res.status(201).json({
            success: true,
            message: "Finance payment created successfully",
            data: payment
        });
    } catch (error) {
        next(error);
    }
};

// Complete a pending payment.
export const completeFinancePaymentController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const validation = completeFinancePaymentSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment completion details",
                errors: validation.error.issues.map(issue => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
        }

        const payment = await completeFinancePayment(
            getTenantDB(req),
            req.params.paymentId as string,
            validation.data.counterpartyAccountId,
            getUserId(req)
        );

        return res.status(200).json({
            success: true,
            message: "Finance payment completed and accounting entry created successfully",
            data: payment
        });
    } catch (error) {
        next(error);
    }
};

// Cancel a pending payment.
export const cancelFinancePaymentController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const payment = await cancelFinancePayment(
            getTenantDB(req),
            req.params.paymentId as string
        );

        return res.status(200).json({
            success: true,
            message: "Finance payment cancelled successfully",
            data: payment
        });
    } catch (error) {
        next(error);
    }
};

// Mark a pending payment as failed.
export const failFinancePaymentController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const payment = await failFinancePayment(
            getTenantDB(req),
            req.params.paymentId as string
        );

        return res.status(200).json({
            success: true,
            message: "Finance payment marked as failed",
            data: payment
        });
    } catch (error) {
        next(error);
    }
};
