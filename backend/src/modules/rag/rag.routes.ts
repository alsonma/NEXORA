
import { Router } from "express";
import multer from "multer";

import { authenticate } from "../auth/auth.middleware.js";
import {
  authorizePermissions
} from "../access/access.middleware.js";

import {
  issueRagAccessToken,
  uploadRagDocument,
  searchRagDocuments,
  answerRagQuestion,
  listRagDocuments,
  deleteRagDocuments
} from "./rag.controller.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1
  }
});

// ==========================================
// INTERNAL RAG TOKEN
// ==========================================

router.post(
  "/internal-token",
  authenticate,
  authorizePermissions("RAG:QUERY"),
  issueRagAccessToken
);

// ==========================================
// UPLOAD DOCUMENT
// ==========================================

router.post(
  "/documents/upload",
  authenticate,
  authorizePermissions("RAG:QUERY"),
  upload.single("file"),
  uploadRagDocument
);

// ==========================================
// SEARCH DOCUMENTS
// ==========================================

router.post(
  "/documents/search",
  authenticate,
  authorizePermissions("RAG:QUERY"),
  searchRagDocuments
);

// ==========================================
// GENERATE AI ANSWERS
// ==========================================

router.post(
  "/documents/answer",
  authenticate,
  authorizePermissions("RAG:QUERY"),
  answerRagQuestion
);

// ==========================================
// LIST DOCUMENTS
// ==========================================

router.get(
  "/documents",
  authenticate,
  authorizePermissions("RAG:QUERY"),
  listRagDocuments
);

// ==========================================
// PERMANENTLY DELETE SELECTED DOCUMENTS
// ==========================================

router.delete(
  "/documents",
  authenticate,
  authorizePermissions("RAG:QUERY"),
  deleteRagDocuments
);

export default router;
