
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";
import { attachTenantDB } from "../platform/tenant/tenant.middleware.js";

import {
    createJobOpeningController,
    getJobOpeningsController,
    getJobOpeningByIdController,
    updateJobOpeningController,
    deleteJobOpeningController
} from "./recruitment.controller.js";

import {
    createCandidateController,
    getCandidatesController,
    getCandidateByIdController,
    updateCandidateController,
    deleteCandidateController
} from "./candidate.controller.js";

import {
    createApplicationController,
    getApplicationsController,
    updateApplicationStatusController
} from "./application.controller.js";

import {
  createInterviewController,
  getInterviewsController,
  getInterviewByIdController,
  updateInterviewController,
  deleteInterviewController
} from "./interview.controller.js";

import {
  createOfferController,
  getOffersController,
  getOfferByIdController,
  updateOfferController,
  deleteOfferController
} from "./offer.controller.js";

const router = Router();

// Authentication and tenant database
router.use(authenticate);
router.use(attachTenantDB);

// =====================================
// JOB OPENING ROUTES
// =====================================

router.post("/jobs", createJobOpeningController);
router.get("/jobs", getJobOpeningsController);
router.get("/jobs/:id", getJobOpeningByIdController);
router.put("/jobs/:id", updateJobOpeningController);
router.delete("/jobs/:id", deleteJobOpeningController);

// =====================================
// CANDIDATE ROUTES
// =====================================

router.post("/candidates", createCandidateController);
router.get("/candidates", getCandidatesController);
router.get("/candidates/:id", getCandidateByIdController);
router.put("/candidates/:id", updateCandidateController);
router.delete("/candidates/:id", deleteCandidateController);

// =====================================
// JOB APPLICATION ROUTES
// =====================================

router.post("/applications", createApplicationController);
router.get("/applications", getApplicationsController);
router.patch("/applications/:id/status", updateApplicationStatusController);

// INTERVIEWS
router.post("/interviews", createInterviewController);
router.get("/interviews", getInterviewsController);
router.get("/interviews/:id", getInterviewByIdController);
router.put("/interviews/:id", updateInterviewController);
router.delete("/interviews/:id", deleteInterviewController);

// =====================================
// JOB OFFER ROUTES
// =====================================

router.post("/offers", createOfferController);
router.get("/offers", getOffersController);
router.get("/offers/:id", getOfferByIdController);
router.patch("/offers/:id", updateOfferController);
router.delete("/offers/:id", deleteOfferController);

export default router;
