
import { Prisma } from "../../generated/tenant-prisma/client.js";
import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

import type {
  CreateFinanceTaxInput,
  UpdateFinanceTaxInput
} from "./finance-tax.validation.js";

export class FinanceTaxError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "FinanceTaxError";
    this.statusCode = statusCode;
  }
}

// Create a tax code.
export const createFinanceTax = async (
  tenantDB: PrismaClient,
  input: CreateFinanceTaxInput
) => {
  const existingTax = await tenantDB.financeTaxCode.findUnique({
    where: { code: input.code }
  });

  if (existingTax) {
    throw new FinanceTaxError(
      "A tax code with this code already exists",
      409
    );
  }

  try {
    return await tenantDB.financeTaxCode.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        taxType: input.taxType,
        rate: new Prisma.Decimal(input.rate),
        countryCode: input.countryCode,
        regionCode: input.regionCode,
        isCompound: input.isCompound,
        isInclusive: input.isInclusive,
        isActive: input.isActive
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new FinanceTaxError(
        "A tax code with this code already exists",
        409
      );
    }

    throw error;
  }
};

// Get all tax codes.
export const getFinanceTaxes = async (
  tenantDB: PrismaClient,
  filters?: {
    countryCode?: string;
    taxType?: "GST" | "VAT" | "SALES_TAX" | "SERVICE_TAX" | "OTHER";
    isActive?: boolean;
    search?: string;
  }
) => {
  return tenantDB.financeTaxCode.findMany({
    where: {
      ...(filters?.countryCode && {
        countryCode: filters.countryCode.toUpperCase()
      }),
      ...(filters?.taxType && {
        taxType: filters.taxType
      }),
      ...(filters?.isActive !== undefined && {
        isActive: filters.isActive
      }),
      ...(filters?.search && {
        OR: [
          {
            code: {
              contains: filters.search,
              mode: "insensitive"
            }
          },
          {
            name: {
              contains: filters.search,
              mode: "insensitive"
            }
          }
        ]
      })
    },
    orderBy: [
      { countryCode: "asc" },
      { code: "asc" }
    ]
  });
};

// Get one tax code.
export const getFinanceTaxById = async (
  tenantDB: PrismaClient,
  taxId: string
) => {
  const tax = await tenantDB.financeTaxCode.findUnique({
    where: { id: taxId }
  });

  if (!tax) {
    throw new FinanceTaxError("Finance tax code not found", 404);
  }

  return tax;
};

// Update a tax code.
export const updateFinanceTax = async (
  tenantDB: PrismaClient,
  taxId: string,
  input: UpdateFinanceTaxInput
) => {
  const tax = await tenantDB.financeTaxCode.findUnique({
    where: { id: taxId }
  });

  if (!tax) {
    throw new FinanceTaxError("Finance tax code not found", 404);
  }

  if (input.code && input.code !== tax.code) {
    const existingTax = await tenantDB.financeTaxCode.findUnique({
      where: { code: input.code }
    });

    if (existingTax) {
      throw new FinanceTaxError(
        "A tax code with this code already exists",
        409
      );
    }
  }

  try {
    return await tenantDB.financeTaxCode.update({
      where: { id: taxId },
      data: {
        ...input,
        ...(input.rate !== undefined && {
          rate: new Prisma.Decimal(input.rate)
        })
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new FinanceTaxError(
        "A tax code with this code already exists",
        409
      );
    }

    throw error;
  }
};
