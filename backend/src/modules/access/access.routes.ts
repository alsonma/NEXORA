
import { Router } from "express";
import { authenticate } from "../auth/auth.middleware.js";
import { authorizeRoles } from "./access.middleware.js";

const router = Router();

// Example protected administrator endpoint
router.get(
  "/admin-only",
  authenticate,
  authorizeRoles("ADMIN"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Administrator access granted"
    });
  }
);

export default router;
