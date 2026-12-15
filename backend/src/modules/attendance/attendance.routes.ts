
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { attachTenantDB } from "../platform/tenant/tenant.middleware.js";
import { authorizePermissions } from "../access/access.middleware.js";
import { authorizeRoles } from "../access/access.middleware.js";

import {
  checkInController,
  checkOutController,
  createManualAttendanceController,
  endBreakController,
  getAttendanceDashboardController,
  getAttendancePolicyController,
  getAttendanceRecordsController,
  getAttendanceReportSummaryController,
  getMyAttendanceController,
  startBreakController,
  updateAttendanceController,
  updateAttendancePolicyController
} from "./attendance.controller.js";

const router = Router();

// Every attendance route requires authentication
router.use(authenticate);

// Connect the authenticated user's tenant database
router.use(attachTenantDB);

// Employee self-service
router.get("/me", getMyAttendanceController);

router.post(
  "/check-in",
  authorizePermissions("ATTENDANCE:CREATE"),
  checkInController
);

router.post(
  "/check-out",
  authorizePermissions("ATTENDANCE:CREATE"),
  checkOutController
);

router.post(
  "/break/start",
  authorizePermissions("ATTENDANCE:CREATE"),
  startBreakController
);

router.post(
  "/break/end",
  authorizePermissions("ATTENDANCE:CREATE"),
  endBreakController
);

// Attendance policy settings
router.get(
  "/settings",
  authorizeRoles("ADMIN", "HR_MANAGER", "EMPLOYEE"),
  getAttendancePolicyController
);

router.put(
  "/settings",
  authorizePermissions("ATTENDANCE:UPDATE"),
  updateAttendancePolicyController
);

// Dashboard and reports
router.get(
  "/dashboard",
  authorizePermissions("ATTENDANCE:READ"),
  getAttendanceDashboardController
);

router.get(
  "/reports/summary",
  authorizePermissions("ATTENDANCE:READ"),
  getAttendanceReportSummaryController
);

// Admin attendance management
router.post(
  "/manual",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  createManualAttendanceController
);

router.get(
  "/",
  authorizePermissions("ATTENDANCE:READ"),
  getAttendanceRecordsController
);

router.patch(
  "/:id",
  authorizePermissions("ATTENDANCE:UPDATE"),
  updateAttendanceController
);

export default router;
