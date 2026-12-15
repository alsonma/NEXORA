
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { authorizePermissions } from "./access.middleware.js";

import {
  getMyCompanyPermissions,
  getMyCompanyRolePermissions,
  changeMyCompanyRolePermissions
} from "./tenant-access-control.controller.js";

import {
  getMyEffectivePermissionsController
} from "./tenant-access-control.controller.js";

const router = Router();

router.use(authenticate);

router.get(
  "/permissions",
  authorizePermissions("ROLE:PERMISSION:READ"),
  getMyCompanyPermissions
);

router.get(
  "/roles/:roleCode/permissions",
  authorizePermissions("ROLE:PERMISSION:READ"),
  getMyCompanyRolePermissions
);

router.put(
  "/roles/:roleCode/permissions",
  authorizePermissions("ROLE:PERMISSION:UPDATE"),
  changeMyCompanyRolePermissions
);

router.get(
  "/permissions/me",
  getMyEffectivePermissionsController
);

export default router;
