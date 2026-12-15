
import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";
import { authorizeRoles } from "../../access/access.middleware.js";
import { attachTenantDB } from "../../platform/tenant/tenant.middleware.js";

import {
  createDesignationController,
  getAllDesignationsController,
  getDesignationByIdController,
  updateDesignationController,
  deactivateDesignationController
} from "./designation.controller.js";

const router = Router();

router.use(authenticate);
router.use(attachTenantDB);

// Create designation
router.post(
  "/",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  createDesignationController
);

// Get all designations
router.get(
  "/",
  getAllDesignationsController
);

// Get designation by ID
router.get(
  "/:id",
  getDesignationByIdController
);

// Update designation
router.put(
  "/:id",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  updateDesignationController
);

// Deactivate designation
router.patch(
  "/:id/deactivate",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  deactivateDesignationController
);

export default router;
