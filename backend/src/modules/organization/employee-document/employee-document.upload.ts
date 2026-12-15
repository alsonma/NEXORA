
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

import type { AuthRequest } from "../../auth/auth.middleware.js";
import type { Request, Response, NextFunction } from "express";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const allowedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png"
];

const getTenantUploadDirectory = (req: AuthRequest) => {
  if (!req.user?.tenantId) {
    throw new Error("Tenant information is missing");
  }

  const uploadDirectory = path.resolve(
    process.cwd(),
    "private-uploads",
    req.user.tenantId
  );

  fs.mkdirSync(uploadDirectory, { recursive: true });

  return uploadDirectory;
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    try {
      callback(null, getTenantUploadDirectory(req as AuthRequest));
    } catch (error) {
      callback(error as Error, "");
    }
  },

  filename: (_req, file, callback) => {
    const extensions: Record<string, string> = {
      "application/pdf": ".pdf",
      "image/jpeg": ".jpg",
      "image/png": ".png"
    };

    const extension = extensions[file.mimetype];

    if (!extension) {
      callback(new Error("Unsupported document format"), "");
      return;
    }

    callback(null, `${randomUUID()}${extension}`);
  }
});

const fileFilter: multer.Options["fileFilter"] = (
  _req,
  file,
  callback
) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    callback(
      new Error("Only PDF, JPG and PNG files are allowed")
    );
    return;
  }

  callback(null, true);
};


const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
}).single("document");

export const handleEmployeeDocumentUpload = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  multerUpload(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        const statusCode =
          error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        res.status(statusCode).json({
          success: false,
          message:
            error.code === "LIMIT_FILE_SIZE"
              ? "Document cannot exceed 5 MB"
              : error.message
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: error.message || "Document upload failed"
      });
      return;
    }

    next();
  });
};

