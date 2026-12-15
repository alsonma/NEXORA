import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";

import {
  authorizePlatformPermissions
} from "../../access/access.middleware.js";

import {
  listPlatformRoles,
  listPlatformPermissions,
  getPlatformRoleDetails,
  changeRolePermissions,
  listAvailableTenantPermissions,
  getCompanyAllowedPermissions,
  changeCompanyAllowedPermissions,
  getCompanyRolePermissions,
  changeCompanyRolePermissions,
  listCompanyRoles
} from "./access-control.controller.js";

const router = Router();

router.use(authenticate);


// --------------------------------
// Existing platform access control
// --------------------------------

// View platform roles
router.get(
  "/roles",
  authorizePlatformPermissions("PLATFORM:ROLE:READ"),
  listPlatformRoles
);

// View platform permissions
router.get(
  "/permissions",
  authorizePlatformPermissions("PLATFORM:PERMISSION:READ"),
  listPlatformPermissions
);

// View permissions assigned to a platform role
router.get(
  "/roles/:roleId/permissions",
  authorizePlatformPermissions("PLATFORM:ROLE:READ"),
  getPlatformRoleDetails
);

// Update permissions assigned to a platform role
router.put(
  "/roles/:roleId/permissions",
  authorizePlatformPermissions(
    "PLATFORM:ROLE:UPDATE",
    "PLATFORM:PERMISSION:UPDATE"
  ),
  changeRolePermissions
);

// --------------------------------
// Company-specific access control
// Super Admin only
// --------------------------------

// List company roles
router.get(
  "/company-roles",
  authorizePlatformPermissions("PLATFORM:ROLE:READ"),
  listCompanyRoles
);

// List all available tenant permissions
router.get(
  "/tenant-permissions",
  authorizePlatformPermissions("PLATFORM:PERMISSION:READ"),
  listAvailableTenantPermissions
);

// View permissions approved for a company
router.get(
  "/tenants/:tenantId/permissions",
  authorizePlatformPermissions("PLATFORM:PERMISSION:READ"),
  getCompanyAllowedPermissions
);

// Update permissions approved for a company
router.put(
  "/tenants/:tenantId/permissions",
  authorizePlatformPermissions("PLATFORM:PERMISSION:UPDATE"),
  changeCompanyAllowedPermissions
);

// View permissions assigned to a company role
router.get(
  "/tenants/:tenantId/roles/:roleCode/permissions",
  authorizePlatformPermissions("PLATFORM:PERMISSION:READ"),
  getCompanyRolePermissions
);

// Update permissions assigned to a company role
router.put(
  "/tenants/:tenantId/roles/:roleCode/permissions",
  authorizePlatformPermissions("PLATFORM:PERMISSION:UPDATE"),
  changeCompanyRolePermissions
);

export default router;
