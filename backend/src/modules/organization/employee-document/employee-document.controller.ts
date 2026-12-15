
import type { Response, NextFunction } from "express";
import fs from "node:fs/promises";

import type { TenantRequest } from "../../platform/tenant/tenant.middleware.js";

import { createEmployeeDocument } from "./employee-document.service.js";
import { createEmployeeDocumentSchema } from "./employee-document.validation.js";
import path from "node:path";

import {
  getMyEmployeeDocuments,
  getEmployeeDocuments,
  getDocumentForDownload,
  softDeleteEmployeeDocument,
  getExpiringEmployeeDocuments
} from "./employee-document.service.js";


export const uploadEmployeeDocumentController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection not available"
      });
    }

    if (
      !req.user ||
      req.user.sessionType !== "TENANT" ||
      !req.user.tenantId
    ) {
      return res.status(403).json({
        success: false,
        message: "Valid tenant authentication required"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a document"
      });
    }

    const validation = createEmployeeDocumentSchema.safeParse({
      employeeId: req.body.employeeId,
      documentType: req.body.documentType,
      documentName: req.body.documentName,
      expiryDate: req.body.expiryDate || undefined
    });

    if (!validation.success) {
      await fs.unlink(req.file.path).catch(() => undefined);

      return res.status(400).json({
        success: false,
        message: "Document validation failed",
        errors: validation.error.flatten()
      });
    }

    try {
      const document = await createEmployeeDocument(
        req.tenantDB,
        req.user.tenantId,
        req.user.userId,
        validation.data,
        req.file
      );

      const {
        storageKey: _storageKey,
        ...safeDocument
      } = document;

      return res.status(201).json({
        success: true,
        message: "Employee document uploaded successfully",
        data: safeDocument
      });
    } catch (error) {
      await fs.unlink(req.file.path).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    next(error);
  }
};


export const getMyEmployeeDocumentsController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB || !req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication or tenant connection missing"
      });
    }

    const documents = await getMyEmployeeDocuments(
      req.tenantDB,
      req.user.userId
    );

    return res.status(200).json({
      success: true,
      message: "Your documents retrieved successfully",
      data: documents
    });
  } catch (error) {
    next(error);
  }
};


export const getEmployeeDocumentsController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      return res.status(500).json({
        success: false,
        message: "Tenant database connection not available"
      });
    }

    const employeeId = req.params.employeeId;

    if (typeof employeeId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID"
      });
    }

    const documents = await getEmployeeDocuments(
      req.tenantDB,
      employeeId
    );

    return res.status(200).json({
      success: true,
      message: "Employee documents retrieved successfully",
      data: documents
    });
  } catch (error) {
    next(error);
  }
};



export const downloadEmployeeDocumentController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (
      !req.tenantDB ||
      !req.user ||
      req.user.sessionType !== "TENANT" ||
      !req.user.tenantId
    ) {
      return res.status(403).json({
        success: false,
        message: "Valid tenant authentication required"
      });
    }

    const documentId = req.params.id;

    if (typeof documentId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID"
      });
    }

    const document = await getDocumentForDownload(
      req.tenantDB,
      documentId,
      req.user.userId,
      req.user.role
    );

    // Only accept storage keys belonging to this tenant.
    const expectedPrefix = `${req.user.tenantId}/`;
    const storageKey = document.storageKey;

    if (
      !storageKey.startsWith(expectedPrefix) ||
      storageKey.includes("\\")
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid document storage location"
      });
    }

    const filename = storageKey.slice(expectedPrefix.length);

    // Do not allow directory traversal.
    if (
      !filename ||
      filename !== path.basename(filename)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid document storage location"
      });
    }

    const tenantDirectory = path.resolve(
      process.cwd(),
      "private-uploads",
      req.user.tenantId
    );

    const filePath = path.resolve(tenantDirectory, filename);

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "Document file not found in storage"
      });
    }

    return res.download(
      filePath,
      path.basename(document.originalName)
    );
  } catch (error) {
    next(error);
  }
};
export const deleteEmployeeDocumentController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (
      !req.tenantDB ||
      !req.user ||
      req.user.sessionType !== "TENANT" ||
      !req.user.tenantId
    ) {
      res.status(403).json({
        success: false,
        message: "Valid tenant authentication required"
      });
      return;
    }

    const document = await softDeleteEmployeeDocument(
      req.tenantDB,
      req.params.id as string
    );


    const tenantId = req.user.tenantId;
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found"
      });
    }

    const storageKey = document.storageKey;

    // Remove the physical file only if its path belongs to this tenant.
    if (storageKey) {
      const prefix = `${tenantId}/`;
      const filename = storageKey.slice(prefix.length);

      if (
        storageKey.startsWith(prefix) &&
        filename.length > 0 &&
        filename === path.basename(filename) &&
        !filename.includes("\\")
      ) {
        const tenantDirectory = path.resolve(
          process.cwd(),
          "private-uploads",
          tenantId
        );

        const filePath = path.resolve(tenantDirectory, filename);

        if (path.dirname(filePath) === tenantDirectory) {
          try {
            await fs.unlink(filePath);
          } catch (error) {
            // The database record is already soft-deleted.
            // Log cleanup failures for later investigation.
            const fileError = error as NodeJS.ErrnoException;

            if (fileError.code !== "ENOENT") {
              console.error("Document file cleanup failed:", error);
            }
          }
        }
      }
    }

    res.status(200).json({
      success: true,
      message: "Employee document deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};
export const getExpiringEmployeeDocumentsController = async (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantDB) {
      res.status(400).json({
        success: false,
        message: "Tenant database connection is missing"
      });
      return;
    }

    const requestedDays = Number(req.query.days ?? 30);

    if (
      !Number.isInteger(requestedDays) ||
      requestedDays < 1 ||
      requestedDays > 365
    ) {
      res.status(400).json({
        success: false,
        message: "Days must be a number between 1 and 365"
      });
      return;
    }

    const documents = await getExpiringEmployeeDocuments(
      req.tenantDB,
      requestedDays
    );

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents
    });
  } catch (error) {
    next(error);
  }
};