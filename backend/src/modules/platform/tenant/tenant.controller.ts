
import {
  Request,
  Response,
  NextFunction
} from "express";

import type {
  TenantAuthRequest
} from "../../auth/auth.middleware.js";

import {
  registerTenant,
  getAllTenants,
  getTenantById,
  updateTenantStatus,
  getCompanyProfileByTenantId,
  updateCompanyProfile,
  getModuleCatalogue,
  updateTenantModule
} from "./tenant.service.js";

import {
  registerTenantSchema,
  updateCompanyProfileSchema,
  updateTenantModuleSchema
} from "./tenant.validation.js";

// ==========================================
// PLATFORM SUPER ADMIN — REGISTER COMPANY
// ==========================================

export const createTenant = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = registerTenantSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid company information",
        errors: validation.error.flatten()
      });
    }

    const tenant = await registerTenant(validation.data);

    return res.status(201).json({
      success: true,
      message: "Company registered successfully",
      data: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        businessType: tenant.businessType,
        status: tenant.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PLATFORM SUPER ADMIN — GET ALL COMPANIES
// ==========================================

export const listTenants = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenants = await getAllTenants();

    return res.status(200).json({
      success: true,
      message: "Companies retrieved successfully",
      data: tenants
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PLATFORM SUPER ADMIN — GET COMPANY DETAILS
// ==========================================

export const getTenantDetails = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.params.tenantId;

    if (typeof tenantId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID"
      });
    }

    const tenant = await getTenantById(tenantId);

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Company details retrieved successfully",
      data: tenant
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PLATFORM SUPER ADMIN — CHANGE COMPANY STATUS
// ==========================================

export const changeTenantStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.params.tenantId;

    if (typeof tenantId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID"
      });
    }

    const status = req.body.status;

    if (status !== "active" && status !== "suspended") {
      return res.status(400).json({
        success: false,
        message: "Status must be active or suspended"
      });
    }

    const tenant = await updateTenantStatus(
      tenantId,
      status
    );

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: `Company ${status === "active" ? "activated" : "suspended"} successfully`,
      data: tenant
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// TENANT ADMIN — GET OWN COMPANY PROFILE
// ==========================================

export const getMyCompanyProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const tenantReq = req as TenantAuthRequest;
    const tenantId = tenantReq.user.tenantId;

    const company = await getCompanyProfileByTenantId(
      tenantId
    );

    if (!company) {
      res.status(404).json({
        success: false,
        message: "Company profile not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Company profile retrieved successfully",
      data: company
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// TENANT ADMIN — UPDATE OWN COMPANY PROFILE
// ==========================================

export const updateMyCompanyProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const tenantReq = req as TenantAuthRequest;

    const validation = updateCompanyProfileSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid company profile information",
        errors: validation.error.flatten()
      });
      return;
    }

    const tenantId = tenantReq.user.tenantId;

    const company = await updateCompanyProfile(
      tenantId,
      validation.data
    );

    if (!company) {
      res.status(404).json({
        success: false,
        message: "Company profile not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Company profile updated successfully",
      data: company
    });
  } catch (error) {
    next(error);
  }
};


// ==========================================
// PLATFORM SUPER ADMIN — GET MODULE CATALOGUE
// ==========================================

export const listModules = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const modules = await getModuleCatalogue();

    return res.status(200).json({
      success: true,
      message: "Module catalogue retrieved successfully",
      data: modules
    });
  } catch (error) {
    next(error);
  }
};

export const changeTenantModuleStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = String(req.params.tenantId);
    const moduleCode = String(req.params.moduleCode);

    const validation = updateTenantModuleSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid module status data",
        errors: validation.error.flatten()
      });
    }

    const result = await updateTenantModule(
      tenantId,
      moduleCode,
      validation.data.isEnabled
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Company not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Company module status updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};