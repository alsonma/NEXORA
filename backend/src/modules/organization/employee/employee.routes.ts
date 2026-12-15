import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";
import { attachTenantDB } from "../../platform/tenant/tenant.middleware.js";
import { authorizePermissions } from "../../access/access.middleware.js";

import {
  createEmployeeController,
  getAllEmployeesController,
  getEmployeeByIdController,
  updateEmployeeController,
  deactivateEmployeeController,
  getMyEmployeeProfileController,
  updateMyEmployeeProfileController
} from "./employee.controller.js";

import {
  getEmployeeDashboardSummaryController
} from "./employee.controller.js";

const router = Router();

// Authentication
router.use(authenticate);

// Connect to the logged-in user's company database
router.use(attachTenantDB);

// Employee self-service APIs
// Employees can access only their own profile through these endpoints.
router.get("/me", getMyEmployeeProfileController);
router.patch("/me", updateMyEmployeeProfileController);

// Create employee
router.post(
  "/",
  authorizePermissions("EMPLOYEE:CREATE"),
  createEmployeeController
);

// View all employees
router.get(
  "/",
  authorizePermissions("EMPLOYEE:READ"),
  getAllEmployeesController
);

// View employee by ID
router.get(
  "/:id",
  authorizePermissions("EMPLOYEE:READ"),
  getEmployeeByIdController
);

// Update employee
router.put(
  "/:id",
  authorizePermissions("EMPLOYEE:UPDATE"),
  updateEmployeeController
);

// Deactivate employee
router.patch(
  "/:id/deactivate",
  authorizePermissions("EMPLOYEE:DELETE"),
  deactivateEmployeeController
);

router.get(
  "/dashboard/summary",
  authorizePermissions("EMPLOYEE:READ"),
  getEmployeeDashboardSummaryController
);

export default router;