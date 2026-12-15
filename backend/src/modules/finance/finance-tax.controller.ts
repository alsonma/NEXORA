
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import {
  createFinanceTaxSchema,
  updateFinanceTaxSchema
} from "./finance-tax.validation.js";

import {
  createFinanceTax,
  getFinanceTaxes,
  getFinanceTaxById,
  updateFinanceTax
} from "./finance-tax.service.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

// Get all tax codes.
export const getFinanceTaxesController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const countryCode = req.query.countryCode;
    const taxType = req.query.taxType;
    const isActive = req.query.isActive;
    const search = req.query.search;

    const validTaxTypes = [
      "GST",
      "VAT",
      "SALES_TAX",
      "SERVICE_TAX",
      "OTHER"
    ];

    if (
      countryCode !== undefined &&
      (typeof countryCode !== "string" ||
        countryCode.trim().length !== 2)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid country code"
      });
    }

    if (
      taxType !== undefined &&
      (typeof taxType !== "string" ||
        !validTaxTypes.includes(taxType))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid tax type"
      });
    }

    if (
      isActive !== undefined &&
      isActive !== "true" &&
      isActive !== "false"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid active status"
      });
    }

    if (search !== undefined && typeof search !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid search value"
      });
    }

    const taxes = await getFinanceTaxes(getTenantDB(req), {
      countryCode:
        typeof countryCode === "string"
          ? countryCode.trim().toUpperCase()
          : undefined,

      taxType: taxType as
        | "GST"
        | "VAT"
        | "SALES_TAX"
        | "SERVICE_TAX"
        | "OTHER"
        | undefined,

      isActive:
        isActive === "true"
          ? true
          : isActive === "false"
            ? false
            : undefined,

      search: typeof search === "string" ? search.trim() : undefined
    });

    return res.status(200).json({
      success: true,
      message: "Finance tax codes retrieved successfully",
      data: taxes
    });
  } catch (error) {
    next(error);
  }
};

// Get tax code by ID.
export const getFinanceTaxByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tax = await getFinanceTaxById(
      getTenantDB(req),
      req.params.taxId as string
    );

    return res.status(200).json({
      success: true,
      message: "Finance tax code retrieved successfully",
      data: tax
    });
  } catch (error) {
    next(error);
  }
};

// Create tax code.
export const createFinanceTaxController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createFinanceTaxSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid finance tax code",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const tax = await createFinanceTax(
      getTenantDB(req),
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Finance tax code created successfully",
      data: tax
    });
  } catch (error) {
    next(error);
  }
};

// Update tax code.
export const updateFinanceTaxController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = updateFinanceTaxSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid finance tax code update",
        errors: validation.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const tax = await updateFinanceTax(
      getTenantDB(req),
      req.params.taxId as string,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Finance tax code updated successfully",
      data: tax
    });
  } catch (error) {
    next(error);
  }
};
