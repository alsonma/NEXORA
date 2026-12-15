
import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";
import { authorizeRoles } from "../../access/access.middleware.js";

import { attachTenantDB } from "../../platform/tenant/tenant.middleware.js";

import {
  createDepartmentController,
  getAllDepartmentsController,
  getDepartmentByIdController,
  updateDepartmentController,
  deactivateDepartmentController
} from "./department.controller.js";

const router = Router();

// All department routes require authentication
// and an active tenant database connection.
router.use(authenticate);
router.use(attachTenantDB);

// Only ADMIN and HR_MANAGER can manage departments.
router.post(
  "/",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  createDepartmentController
);

router.get(
  "/",
  getAllDepartmentsController
);

router.get(
  "/:id",
  getDepartmentByIdController
);

router.put(
  "/:id",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  updateDepartmentController
);

router.patch(
  "/:id/deactivate",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  deactivateDepartmentController
);

export default router;
