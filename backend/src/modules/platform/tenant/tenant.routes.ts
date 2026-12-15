import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";

import {
  authorizePlatformPermissions,
  authorizeRoles
} from "../../access/access.middleware.js";

import {
  createTenant,
  listTenants,
  getTenantDetails,
  changeTenantStatus,
  getMyCompanyProfile,
  updateMyCompanyProfile,
  listModules,
  changeTenantModuleStatus
} from "./tenant.controller.js";

const router = Router();

// ==========================================
// TENANT ADMIN — COMPANY PROFILE
// ==========================================

// Get the logged-in company's profile.
router.get(
  "/my-profile",
  authenticate,
  authorizeRoles("ADMIN"),
  getMyCompanyProfile
);

// Update the logged-in company's profile.
router.patch(
  "/my-profile",
  authenticate,
  authorizeRoles("ADMIN"),
  updateMyCompanyProfile
);


// ==========================================
// PLATFORM SUPER ADMIN — COMPANY MANAGEMENT
// ==========================================

// Get all registered companies.
router.get(
  "/",
  authenticate,
  authorizePlatformPermissions("PLATFORM:TENANT:READ"),
  listTenants
);

// Register a new company.
router.post(
  "/register",
  authenticate,
  authorizePlatformPermissions("PLATFORM:TENANT:CREATE"),
  createTenant
);

// Get the global ERP module catalogue.
// IMPORTANT: Keep this before /:tenantId.
router.get(
  "/modules",
  authenticate,
  authorizePlatformPermissions("PLATFORM:TENANT:READ"),
  listModules
);

// Get company details.
router.get(
  "/:tenantId",
  authenticate,
  authorizePlatformPermissions("PLATFORM:TENANT:READ"),
  getTenantDetails
);

// Suspend or activate a company.
router.patch(
  "/:tenantId/status",
  authenticate,
  authorizePlatformPermissions("PLATFORM:TENANT:SUSPEND"),
  changeTenantStatus
);

// Enable or disable a company module.
router.patch(
  "/:tenantId/modules/:moduleCode",
  authenticate,
  authorizePlatformPermissions("PLATFORM:TENANT:UPDATE"),
  changeTenantModuleStatus
);


export default router;