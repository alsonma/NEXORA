
import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";
import { authorizeRoles } from "../../access/access.middleware.js";
import { attachTenantDB } from "../../platform/tenant/tenant.middleware.js";

import {
  createBranchController,
  getAllBranchesController,
  getBranchByIdController,
  updateBranchController,
  deactivateBranchController
} from "./branch.controller.js";

const router = Router();

// Protect all branch routes.
router.use(authenticate);
router.use(attachTenantDB);

// Create branch.
router.post(
  "/",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  createBranchController
);

// Get all branches.
router.get(
  "/",
  getAllBranchesController
);

// Get branch by ID.
router.get(
  "/:id",
  getBranchByIdController
);

// Update branch.
router.put(
  "/:id",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  updateBranchController
);

// Deactivate branch.
router.patch(
  "/:id/deactivate",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  deactivateBranchController
);

export default router;
