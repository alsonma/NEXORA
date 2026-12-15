
import { Router } from "express";

import { authenticate } from "../auth.middleware.js";

import {
  authorizeRoles
} from "../../access/access.middleware.js";

import {
  inviteEmployeeController,
  acceptInvitationController
} from "./invitation.controller.js";

const router = Router();

// Admin and HR Manager can invite employees
router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN", "HR_MANAGER"),
  inviteEmployeeController
);

// Employee accepts an invitation
router.post(
  "/accept",
  acceptInvitationController
);

export default router;
