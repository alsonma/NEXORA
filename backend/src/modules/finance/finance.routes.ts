
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { attachTenantDB } from "../platform/tenant/tenant.middleware.js";
import {
  authorizePermissions,
  authorizeModule
} from "../access/access.middleware.js";

import {
  getFinanceSettingsController,
  updateFinanceSettingsController
} from "./finance-settings.controller.js";

import {
  getFinanceAccountsController,
  getFinanceAccountByIdController,
  createFinanceAccountController,
  updateFinanceAccountController
} from "./finance-account.controller.js";

import {
  getFinanceFiscalYearsController,
  getFinanceFiscalYearByIdController,
  createFinanceFiscalYearController,
  updateFinanceFiscalYearStatusController
} from "./finance-fiscal-year.controller.js";

import {
  getFinanceJournalsController,
  getFinanceJournalByIdController,
  createFinanceJournalController,
  updateFinanceJournalController,
  postFinanceJournalController,
  reverseFinanceJournalController
} from "./finance-journal.controller.js";

import {
  getFinanceTaxesController,
  getFinanceTaxByIdController,
  createFinanceTaxController,
  updateFinanceTaxController
} from "./finance-tax.controller.js";

import {
  getFinancePaymentsController,
  getFinancePaymentByIdController,
  createFinancePaymentController,
  completeFinancePaymentController,
  cancelFinancePaymentController,
  failFinancePaymentController
} from "./finance-payment.controller.js";

import {
  getFinancePaymentMappingController,
  saveFinancePaymentMappingController
} from "./finance-payment-mapping.controller.js";

import {
  getFinanceDashboardController
} from "./finance-dashboard.controller.js";

import {
  getFinanceTrialBalanceController
} from "./finance-trial-balance.controller.js";

const router = Router();

router.use(authenticate);
router.use(authorizeModule("FINANCE"));
router.use(attachTenantDB);

// Finance Settings
router.get(
  "/settings",
  authorizePermissions("FINANCE:SETTINGS:READ"),
  getFinanceSettingsController
);

router.put(
  "/settings",
  authorizePermissions("FINANCE:SETTINGS:UPDATE"),
  updateFinanceSettingsController
);

// Chart of Accounts
router.get(
  "/accounts",
  authorizePermissions("FINANCE:ACCOUNT:READ"),
  getFinanceAccountsController
);

router.get(
  "/accounts/:accountId",
  authorizePermissions("FINANCE:ACCOUNT:READ"),
  getFinanceAccountByIdController
);

router.post(
  "/accounts",
  authorizePermissions("FINANCE:ACCOUNT:CREATE"),
  createFinanceAccountController
);

router.patch(
  "/accounts/:accountId",
  authorizePermissions("FINANCE:ACCOUNT:UPDATE"),
  updateFinanceAccountController
);

// Fiscal Year Management
router.get(
  "/fiscal-years",
  authorizePermissions("FINANCE:FISCAL_YEAR:READ"),
  getFinanceFiscalYearsController
);

router.get(
  "/fiscal-years/:fiscalYearId",
  authorizePermissions("FINANCE:FISCAL_YEAR:READ"),
  getFinanceFiscalYearByIdController
);

router.post(
  "/fiscal-years",
  authorizePermissions("FINANCE:FISCAL_YEAR:CREATE"),
  createFinanceFiscalYearController
);

router.patch(
  "/fiscal-years/:fiscalYearId/status",
  authorizePermissions("FINANCE:FISCAL_YEAR:UPDATE"),
  updateFinanceFiscalYearStatusController
);

// Journal Entries
router.get(
  "/journals",
  authorizePermissions("FINANCE:JOURNAL:READ"),
  getFinanceJournalsController
);

router.get(
  "/journals/:journalId",
  authorizePermissions("FINANCE:JOURNAL:READ"),
  getFinanceJournalByIdController
);

router.post(
  "/journals",
  authorizePermissions("FINANCE:JOURNAL:POST"),
  createFinanceJournalController
);

router.patch(
  "/journals/:journalId",
  authorizePermissions("FINANCE:JOURNAL:UPDATE"),
  updateFinanceJournalController
);

router.post(
  "/journals/:journalId/post",
  authorizePermissions("FINANCE:JOURNAL:CREATE"),
  postFinanceJournalController
);

router.post(
  "/journals/:journalId/reverse",
  authorizePermissions("FINANCE:JOURNAL:REVERSE"),
  reverseFinanceJournalController
);

// Tax Configuration
router.get(
  "/taxes",
  authorizePermissions("FINANCE:TAX:READ"),
  getFinanceTaxesController
);

router.get(
  "/taxes/:taxId",
  authorizePermissions("FINANCE:TAX:READ"),
  getFinanceTaxByIdController
);

router.post(
  "/taxes",
  authorizePermissions("FINANCE:TAX:CREATE"),
  createFinanceTaxController
);

router.patch(
  "/taxes/:taxId",
  authorizePermissions("FINANCE:TAX:UPDATE"),
  updateFinanceTaxController
);

// Payment Mapping
router.get(
  "/payment-mapping",
  authorizePermissions("FINANCE:PAYMENT:READ"),
  getFinancePaymentMappingController
);

router.put(
  "/payment-mapping",
  authorizePermissions("FINANCE:PAYMENT:UPDATE"),
  saveFinancePaymentMappingController
);

// Payment Management
router.get(
  "/payments",
  authorizePermissions("FINANCE:PAYMENT:READ"),
  getFinancePaymentsController
);

router.get(
  "/payments/:paymentId",
  authorizePermissions("FINANCE:PAYMENT:READ"),
  getFinancePaymentByIdController
);

router.post(
  "/payments",
  authorizePermissions("FINANCE:PAYMENT:CREATE"),
  createFinancePaymentController
);

router.post(
  "/payments/:paymentId/complete",
  authorizePermissions("FINANCE:PAYMENT:UPDATE"),
  completeFinancePaymentController
);

router.post(
  "/payments/:paymentId/cancel",
  authorizePermissions("FINANCE:PAYMENT:UPDATE"),
  cancelFinancePaymentController
);

router.post(
  "/payments/:paymentId/fail",
  authorizePermissions("FINANCE:PAYMENT:UPDATE"),
  failFinancePaymentController
);

// Finance Dashboard
router.get(
  "/dashboard",
  authorizePermissions(
    "FINANCE:ACCOUNT:READ",
    "FINANCE:JOURNAL:READ"
  ),
  getFinanceDashboardController
);

// Finance Reports - Trial Balance
router.get(
  "/reports/trial-balance",
  authorizePermissions(
    "FINANCE:ACCOUNT:READ",
    "FINANCE:JOURNAL:READ"
  ),
  getFinanceTrialBalanceController
);

export default router;
