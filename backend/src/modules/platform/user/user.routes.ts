
import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";

import {
  authorizePlatformPermissions
} from "../../access/access.middleware.js";

import {
  listPlatformUsers,
  getPlatformUserDetails,
  changePlatformUserStatus
} from "./user.controller.js";

const router = Router();

// Get all platform users.
router.get(
  "/",
  authenticate,
  authorizePlatformPermissions("PLATFORM:USER:READ"),
  listPlatformUsers
);

// Get platform user details.
router.get(
  "/:userId",
  authenticate,
  authorizePlatformPermissions("PLATFORM:USER:READ"),
  getPlatformUserDetails
);

// Activate or block a platform user.
router.patch(
  "/:userId/status",
  authenticate,
  authorizePlatformPermissions("PLATFORM:USER:STATUS"),
  changePlatformUserStatus
);

export default router;
