
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  getSalaryStructures,
  getSalaryStructureByEmployee,
  createSalaryStructure,
  updateSalaryStructure,
  deleteSalaryStructure,
} from "./salary-structure.service.js";

import {
  createSalaryStructureSchema,
  updateSalaryStructureSchema,
  salaryStructureListQuerySchema,
} from "./salary-structure.validation.js";

import type { PrismaClient } from "../../generated/tenant-prisma/client.js";

type TenantRequest = Request & {
  tenantDB: PrismaClient;
};

const getTenantDB = (req: Request): PrismaClient => {
  return (req as TenantRequest).tenantDB;
};

const getEmployeeId = (req: Request): string => {
  const value = req.params.employeeId;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};

export const getSalaryStructuresController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = salaryStructureListQuerySchema.parse(req.query);

    const result = await getSalaryStructures(
      getTenantDB(req),
      query
    );

    return res.status(200).json({
      success: true,
      message: "Salary structures retrieved successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSalaryStructureByEmployeeController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await getSalaryStructureByEmployee(
      getTenantDB(req),
      getEmployeeId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Salary structure retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const createSalaryStructureController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = createSalaryStructureSchema.parse(req.body);

    const result = await createSalaryStructure(
      getTenantDB(req),
      data
    );

    return res.status(201).json({
      success: true,
      message: "Salary structure created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSalaryStructureController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = updateSalaryStructureSchema.parse(req.body);

    const result = await updateSalaryStructure(
      getTenantDB(req),
      getEmployeeId(req),
      data
    );

    return res.status(200).json({
      success: true,
      message: "Salary structure updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSalaryStructureController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await deleteSalaryStructure(
      getTenantDB(req),
      getEmployeeId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Salary structure deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
