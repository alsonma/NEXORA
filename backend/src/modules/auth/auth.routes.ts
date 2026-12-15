import { Router } from "express";

import {
  registerAdminController,
  loginController,
  createEmployeeInvitationController,
  acceptEmployeeInvitationController
} from "./auth.controller.js";

import { authenticate } from "./auth.middleware.js";
import { authorizeRoles } from "../access/access.middleware.js";

const router = Router();

// Register a company and its first administrator
router.post(
  "/register",
  registerAdminController
);

// Login
router.post(
  "/login",
  loginController
);

// Admin or HR manager invites an employee
router.post(
  "/invite-employee",
  authenticate,
  authorizeRoles("ADMIN", "HR_MANAGER"),
  createEmployeeInvitationController
);

// Employee accepts invitation (public endpoint)
router.post(
  "/accept-invitation",
  acceptEmployeeInvitationController
);

export default router;