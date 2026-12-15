
import type {
  Response,
  NextFunction
} from "express";

import jwt from "jsonwebtoken";

import type {
  AuthRequest
} from "../auth/auth.middleware.js";

import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";

const RAG_TOKEN_ISSUER = "nexora-backend";
const RAG_TOKEN_AUDIENCE = "nexora-rag-service";
const RAG_TOKEN_TYPE = "NEXORA_RAG_ACCESS";
const RAG_TOKEN_LIFETIME_SECONDS = 60;

const getRagTenant = async (req: AuthRequest) => {
  if (
    !req.user ||
    req.user.sessionType !== "TENANT" ||
    !req.user.tenantId ||
    !req.user.membershipId
  ) {
    return null;
  }

  const tenant = await prisma.tenant.findFirst({
    where: {
      id: req.user.tenantId,
      status: "active",
      tenantModules: {
        some: {
          isEnabled: true,
          module: {
            code: "RAG",
            status: "ACTIVE"
          }
        }
      }
    },
    select: {
      databaseName: true
    }
  });

  if (!tenant) {
    return null;
  }

  return {
    tenant,
    user: req.user
  };
};

const createRagAccessToken = (
  user: NonNullable<AuthRequest["user"]>,
  databaseName: string
): string => {
  return jwt.sign(
    {
      tenantId: user.tenantId,
      membershipId: user.membershipId,
      databaseName,
      tokenType: RAG_TOKEN_TYPE
    },
    env.RAG_INTERNAL_API_SECRET,
    {
      algorithm: "HS256",
      subject: user.userId,
      issuer: RAG_TOKEN_ISSUER,
      audience: RAG_TOKEN_AUDIENCE,
      expiresIn: RAG_TOKEN_LIFETIME_SECONDS
    }
  );
};

// ==========================================
// GENERATE INTERNAL RAG TOKEN
// ==========================================

export const issueRagAccessToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const context = await getRagTenant(req);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "AI Knowledge Assistant is not enabled for this company"
      });
      return;
    }

    const token = createRagAccessToken(
      context.user,
      context.tenant.databaseName
    );

    res.status(200).json({
      success: true,
      message: "RAG access token generated successfully",
      accessToken: token,
      tokenType: "Bearer",
      expiresIn: RAG_TOKEN_LIFETIME_SECONDS
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPLOAD DOCUMENT THROUGH FASTAPI
// ==========================================

export const uploadRagDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please select a document to upload"
      });
      return;
    }

    const context = await getRagTenant(req);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "AI Knowledge Assistant is not enabled for this company"
      });
      return;
    }

    const file = req.file;

    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const extension = file.originalname
      .toLowerCase()
      .slice(file.originalname.lastIndexOf("."));

    if (!allowedExtensions.includes(extension)) {
      res.status(415).json({
        success: false,
        message: "Only PDF, DOCX and TXT files are supported"
      });
      return;
    }

    const titleValue = req.body?.title;
    const descriptionValue = req.body?.description;

    if (
      titleValue !== undefined &&
      (typeof titleValue !== "string" ||
        !titleValue.trim() ||
        titleValue.trim().length > 255)
    ) {
      res.status(400).json({
        success: false,
        message: "Title must contain 1 to 255 characters"
      });
      return;
    }

    if (
      descriptionValue !== undefined &&
      (typeof descriptionValue !== "string" ||
        descriptionValue.length > 10000)
    ) {
      res.status(400).json({
        success: false,
        message: "Description must not exceed 10000 characters"
      });
      return;
    }

    const accessToken = createRagAccessToken(
      context.user,
      context.tenant.databaseName
    );

    const formData = new FormData();

    const fileBlob = new Blob(
      [new Uint8Array(file.buffer)],
      { type: file.mimetype }
    );

    formData.append(
      "file",
      fileBlob,
      file.originalname
    );

    if (typeof titleValue === "string" && titleValue.trim()) {
      formData.append("title", titleValue.trim());
    }

    if (typeof descriptionValue === "string") {
      formData.append("description", descriptionValue);
    }

    const serviceUrl = env.RAG_SERVICE_URL.replace(/\/+$/, "");

    const ragResponse = await fetch(
      `${serviceUrl}/api/v1/internal/documents/upload`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        body: formData,
        signal: AbortSignal.timeout(60000)
      }
    );

    const responseText = await ragResponse.text();

    let responseData: unknown;

    try {
      responseData = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      responseData = {
        success: false,
        message: "Invalid response from RAG service"
      };
    }

    if (!ragResponse.ok) {
      res.status(ragResponse.status).json({
        success: false,
        message: "RAG document upload failed",
        details: responseData
      });
      return;
    }

    res.status(201).json(responseData);
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      res.status(504).json({
        success: false,
        message: "RAG service request timed out"
      });
      return;
    }

    next(error);
  }
};

// ==========================================
// SEARCH / RETRIEVE DOCUMENT CHUNKS
// ==========================================

export const searchRagDocuments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const query = req.body?.query;
    const requestedTopK = req.body?.top_k ?? 5;

    if (
      typeof query !== "string" ||
      !query.trim() ||
      query.trim().length > 2000
    ) {
      res.status(400).json({
        success: false,
        message: "Search query must contain 1 to 2000 characters"
      });
      return;
    }

    if (
      !Number.isInteger(requestedTopK) ||
      requestedTopK < 1 ||
      requestedTopK > 20
    ) {
      res.status(400).json({
        success: false,
        message: "top_k must be between 1 and 20"
      });
      return;
    }

    const context = await getRagTenant(req);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "AI Knowledge Assistant is not enabled for this company"
      });
      return;
    }

    const accessToken = createRagAccessToken(
      context.user,
      context.tenant.databaseName
    );

    const serviceUrl = env.RAG_SERVICE_URL.replace(/\/+$/, "");

    const ragResponse = await fetch(
      `${serviceUrl}/api/v1/internal/retrieve`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: query.trim(),
          top_k: requestedTopK
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const responseText = await ragResponse.text();

    let responseData: unknown;

    try {
      responseData = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      responseData = {
        success: false,
        message: "Invalid response from RAG service"
      };
    }

    if (!ragResponse.ok) {
      res.status(ragResponse.status).json({
        success: false,
        message: "RAG document search failed",
        details: responseData
      });
      return;
    }

    res.status(200).json(responseData);
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      res.status(504).json({
        success: false,
        message: "RAG search request timed out"
      });
      return;
    }

    next(error);
  }
};


// ==========================================
// GENERATE AI ANSWER FROM COMPANY DOCUMENTS
// ==========================================

export const answerRagQuestion = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const query = req.body?.query;
    const requestedTopK = req.body?.top_k ?? 5;

    // Validate question
    if (
      typeof query !== "string" ||
      !query.trim() ||
      query.trim().length > 2000
    ) {
      res.status(400).json({
        success: false,
        message: "Question must contain 1 to 2000 characters"
      });
      return;
    }

    // Validate retrieval limit
    if (
      !Number.isInteger(requestedTopK) ||
      requestedTopK < 1 ||
      requestedTopK > 20
    ) {
      res.status(400).json({
        success: false,
        message: "top_k must be between 1 and 20"
      });
      return;
    }

    // Verify tenant and RAG module
    const context = await getRagTenant(req);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "AI Knowledge Assistant is not enabled for this company"
      });
      return;
    }

    // Generate short-lived internal token
    const accessToken = createRagAccessToken(
      context.user,
      context.tenant.databaseName
    );

    const serviceUrl = env.RAG_SERVICE_URL.replace(/\/+$/, "");

    // Forward question to FastAPI
    const ragResponse = await fetch(
      `${serviceUrl}/api/v1/internal/answer`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: query.trim(),
          top_k: requestedTopK
        }),

        // Allow time for local Ollama generation
        signal: AbortSignal.timeout(180000)
      }
    );

    const responseText = await ragResponse.text();

    let responseData: unknown;

    try {
      responseData = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      responseData = {
        success: false,
        message: "Invalid response from RAG service"
      };
    }

    if (!ragResponse.ok) {
      res.status(ragResponse.status).json({
        success: false,
        message: "AI answer generation failed",
        details: responseData
      });
      return;
    }

    res.status(200).json(responseData);

  } catch (error) {

    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      res.status(504).json({
        success: false,
        message: "AI answer generation timed out"
      });
      return;
    }

    next(error);
  }
};
// ==========================================
// LIST TENANT RAG DOCUMENTS
// ==========================================

export const listRagDocuments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const context = await getRagTenant(req);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "AI Knowledge Assistant is not enabled for this company"
      });
      return;
    }

    const accessToken = createRagAccessToken(
      context.user,
      context.tenant.databaseName
    );

    const serviceUrl = env.RAG_SERVICE_URL.replace(/\/+$/, "");

    const ragResponse = await fetch(
      `${serviceUrl}/api/v1/internal/documents`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        signal: AbortSignal.timeout(30000)
      }
    );

    const responseText = await ragResponse.text();

    let responseData: unknown;

    try {
      responseData = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      responseData = {
        success: false,
        message: "Invalid response from RAG service"
      };
    }

    if (!ragResponse.ok) {
      res.status(ragResponse.status).json({
        success: false,
        message: "Unable to load RAG documents",
        details: responseData
      });
      return;
    }

    res.status(200).json(responseData);

  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      res.status(504).json({
        success: false,
        message: "Document listing request timed out"
      });
      return;
    }

    next(error);
  }
};


// ==========================================
// PERMANENTLY DELETE SELECTED RAG DOCUMENTS
// ==========================================

export const deleteRagDocuments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const documentIds = req.body?.documentIds;

    // Validate document IDs
    if (
      !Array.isArray(documentIds) ||
      documentIds.length < 1 ||
      documentIds.length > 100 ||
      !documentIds.every(
        (id: unknown) =>
          typeof id === "string" &&
          /^c[a-z0-9]{24}$/.test(id)
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Select between 1 and 100 valid documents"
      });
      return;
    }

    // Reject duplicate IDs
    if (new Set(documentIds).size !== documentIds.length) {
      res.status(400).json({
        success: false,
        message: "Duplicate document IDs are not allowed"
      });
      return;
    }

    // Verify tenant and RAG module
    const context = await getRagTenant(req);

    if (!context) {
      res.status(403).json({
        success: false,
        message: "AI Knowledge Assistant is not enabled for this company"
      });
      return;
    }

    // Generate short-lived internal token
    const accessToken = createRagAccessToken(
      context.user,
      context.tenant.databaseName
    );

    const serviceUrl = env.RAG_SERVICE_URL.replace(/\/+$/, "");

    // Forward deletion request to FastAPI
    const ragResponse = await fetch(
      `${serviceUrl}/api/v1/internal/documents`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          documentIds
        }),
        signal: AbortSignal.timeout(120000)
      }
    );

    const responseText = await ragResponse.text();

    let responseData: unknown;

    try {
      responseData = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      responseData = {
        success: false,
        message: "Invalid response from RAG service"
      };
    }

    if (!ragResponse.ok) {
      res.status(ragResponse.status).json({
        success: false,
        message: "Unable to delete selected documents",
        details: responseData
      });
      return;
    }

    res.status(200).json(responseData);

  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      res.status(504).json({
        success: false,
        message: "Document deletion request timed out"
      });
      return;
    }

    next(error);
  }
};
