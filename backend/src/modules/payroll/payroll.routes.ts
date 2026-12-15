
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { attachTenantDB } from "../platform/tenant/tenant.middleware.js";
import { authorizePermissions } from "../access/access.middleware.js";
import { generatePayrollController } from "./payroll-generation.controller.js";

import {
  getSalaryStructuresController,
  getSalaryStructureByEmployeeController,
  createSalaryStructureController,
  updateSalaryStructureController,
  deleteSalaryStructureController,
} from "./salary-structure.controller.js";

import {
  getPayrollRunsController,
  getMyPayslipsController,
  updatePayrollRunStatusController,
} from "./payroll-run.controller.js";
import {
  markPayrollItemAsPaidController,
} from "./payroll-generation.controller.js";

const router = Router();

router.use(authenticate);
router.use(attachTenantDB);
// Employee self-service payslips
router.get("/me/payslips", getMyPayslipsController);

// Salary structure routes

router.get(
  "/salary-structures",
  authorizePermissions("PAYROLL:READ"),
  getSalaryStructuresController
);

router.get(
  "/salary-structures/employee/:employeeId",
  authorizePermissions("PAYROLL:READ"),
  getSalaryStructureByEmployeeController
);

router.post(
  "/salary-structures",
  authorizePermissions("PAYROLL:CREATE"),
  createSalaryStructureController
);

router.patch(
  "/salary-structures/employee/:employeeId",
  authorizePermissions("PAYROLL:UPDATE"),
  updateSalaryStructureController
);

router.delete(
  "/salary-structures/employee/:employeeId",
  authorizePermissions("PAYROLL:DELETE"),
  deleteSalaryStructureController
);

router.post(
  "/generate",
  authorizePermissions("PAYROLL:CREATE"),
  generatePayrollController
);

router.get(
  "/runs",
  authorizePermissions("PAYROLL:READ"),
  getPayrollRunsController
);

router.patch(
  "/runs/:runId/status",
  authorizePermissions("PAYROLL:UPDATE"),
  updatePayrollRunStatusController
);

router.patch(
  "/items/:itemId/pay",
  authorizePermissions("PAYROLL:UPDATE"),
  markPayrollItemAsPaidController
);

export default router;
