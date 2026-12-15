
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { attachTenantDB } from "../platform/tenant/tenant.middleware.js";
import { authorizePermissions } from "../access/access.middleware.js";

import {
  createLeaveTypeController,
  getLeaveTypesController,
  updateLeaveTypeController,
  deactivateLeaveTypeController,
  allocateLeaveBalanceController,
  getMyLeaveBalancesController,
  applyForLeaveController,
  getMyLeaveRequestsController,
  getAllLeaveRequestsController,
  reviewLeaveRequestController,
  cancelLeaveRequestController
} from "./leave.controller.js";

const router = Router();

// =====================================
// AUTHENTICATION AND TENANT
// =====================================

router.use(authenticate);
router.use(attachTenantDB);

// =====================================
// EMPLOYEE SELF-SERVICE
// =====================================

router.get("/me/balances", getMyLeaveBalancesController);

router.get("/me/requests", getMyLeaveRequestsController);

router.post("/apply", applyForLeaveController);

router.patch(
  "/:id/cancel",
  cancelLeaveRequestController
);

// =====================================
// LEAVE TYPE MANAGEMENT
// =====================================

router.post(
  "/types",
  authorizePermissions("LEAVE_TYPE:CREATE"),
  createLeaveTypeController
);

router.get("/types", getLeaveTypesController);

router.patch(
  "/types/:id",
  authorizePermissions("LEAVE_TYPE:UPDATE"),
  updateLeaveTypeController
);

router.patch(
  "/types/:id/deactivate",
  authorizePermissions("LEAVE_TYPE:UPDATE"),
  deactivateLeaveTypeController
);

// =====================================
// LEAVE BALANCE MANAGEMENT
// =====================================

router.post(
  "/balances/allocate",
  authorizePermissions("LEAVE_BALANCE:CREATE"),
  allocateLeaveBalanceController
);

// =====================================
// LEAVE ADMINISTRATION
// =====================================

router.get(
  "/",
  authorizePermissions("LEAVE:READ"),
  getAllLeaveRequestsController
);

router.patch(
  "/:id/review",
  authorizePermissions("LEAVE:APPROVE"),
  reviewLeaveRequestController
);

export default router;
