
import { Router } from "express";

import { authenticate } from "../../auth/auth.middleware.js";
import { attachTenantDB } from "../../platform/tenant/tenant.middleware.js";
import { authorizeRoles } from "../../access/access.middleware.js";

import { handleEmployeeDocumentUpload } from "./employee-document.upload.js";

import {
  uploadEmployeeDocumentController,
  getMyEmployeeDocumentsController,
  getEmployeeDocumentsController,
  downloadEmployeeDocumentController,
  deleteEmployeeDocumentController,
  getExpiringEmployeeDocumentsController
} from "./employee-document.controller.js";

const router = Router();

router.use(authenticate);
router.use(attachTenantDB);

// Employee: view own documents
router.get(
  "/me",
  getMyEmployeeDocumentsController
);

// Admin / HR: view documents belonging to an employee
router.get(
  "/employee/:employeeId",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  getEmployeeDocumentsController
);

// Admin / HR: upload employee documents
router.post(
  "/",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  handleEmployeeDocumentUpload,
  uploadEmployeeDocumentController
);

// Download: ownership is checked inside the service
router.get(
  "/:id/download",
  downloadEmployeeDocumentController
);

router.delete(
  "/:id",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  deleteEmployeeDocumentController
);

router.get(
  "/expiring",
  authorizeRoles("ADMIN", "HR_MANAGER"),
  getExpiringEmployeeDocumentsController
);

export default router;
