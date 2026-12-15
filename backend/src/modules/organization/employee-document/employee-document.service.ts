
import type { PrismaClient } from "../../../generated/tenant-prisma/client.js";

interface CreateDocumentData {
  employeeId: string;
  documentType:
    | "RESUME"
    | "IDENTITY"
    | "EDUCATION"
    | "EXPERIENCE"
    | "OFFER_LETTER"
    | "CONTRACT"
    | "OTHER";
  documentName: string;
  expiryDate?: Date | null;
}

interface UploadedFile {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}

// Create an employee document.
export const createEmployeeDocument = async (
  connection: PrismaClient,
  tenantId: string,
  uploadedBy: string,
  data: CreateDocumentData,
  file: UploadedFile
) => {
  const employee = await connection.employee.findFirst({
    where: {
      id: data.employeeId,
      status: "active"
    },
    select: {
      id: true
    }
  });

  if (!employee) {
    throw new Error("Active employee not found");
  }

  const document = await connection.employeeDocument.create({
    data: {
      employeeId: employee.id,
      documentType: data.documentType,
      documentName: data.documentName,
      originalName: file.originalname,
      storageKey: `${tenantId}/${file.filename}`,
      mimeType: file.mimetype,
      fileSize: file.size,
      expiryDate: data.expiryDate ?? null,
      uploadedBy,
      status: "active"
    }
  });

  return document;
};

// Get documents belonging to the logged-in employee.
export const getMyEmployeeDocuments = async (
  connection: PrismaClient,
  userId: string
) => {
  const employee = await connection.employee.findFirst({
    where: {
      userId,
      status: "active"
    },
    select: {
      id: true
    }
  });

  if (!employee) {
    throw new Error("Employee profile not found");
  }

  const documents = await connection.employeeDocument.findMany({
    where: {
      employeeId: employee.id,
      status: "active"
    },
    select: {
      id: true,
      employeeId: true,
      documentType: true,
      documentName: true,
      originalName: true,
      mimeType: true,
      fileSize: true,
      expiryDate: true,
      uploadedBy: true,
      status: true,
      createdAt: true,
      updatedAt: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return documents;
};

// Get documents belonging to a particular employee.
export const getEmployeeDocuments = async (
  connection: PrismaClient,
  employeeId: string
) => {
  const employee = await connection.employee.findFirst({
    where: {
      id: employeeId,
      status: "active"
    },
    select: {
      id: true
    }
  });

  if (!employee) {
    throw new Error("Active employee not found");
  }

  return connection.employeeDocument.findMany({
    where: {
      employeeId: employee.id,
      status: "active"
    },
    select: {
      id: true,
      employeeId: true,
      documentType: true,
      documentName: true,
      originalName: true,
      mimeType: true,
      fileSize: true,
      expiryDate: true,
      uploadedBy: true,
      status: true,
      createdAt: true,
      updatedAt: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });
};

// Get a document for download after checking authorization.
export const getDocumentForDownload = async (
  connection: PrismaClient,
  documentId: string,
  userId: string,
  role: string
) => {
  const document = await connection.employeeDocument.findFirst({
    where: {
      id: documentId,
      status: "active"
    }
  });

  if (!document) {
    throw new Error("Employee document not found");
  }

  // Only ADMIN and HR_MANAGER can download
  // documents belonging to other employees.
  if (!["ADMIN", "HR_MANAGER"].includes(role)) {
    const employee = await connection.employee.findFirst({
      where: {
        id: document.employeeId,
        userId,
        status: "active"
      },
      select: {
        id: true
      }
    });

    if (!employee) {
      throw new Error(
        "You are not authorized to access this document"
      );
    }
  }

  return document;
};

// Soft-delete an employee document.
export const softDeleteEmployeeDocument = async (
  connection: PrismaClient,
  documentId: string
) => {
  const result = await connection.employeeDocument.updateMany({
    where: {
      id: documentId,
      status: "active"
    },
    data: {
      status: "deleted"
    }
  });

  if (result.count !== 1) {
    throw new Error("Active employee document not found");
  }

  return connection.employeeDocument.findUnique({
    where: {
      id: documentId
    }
  });
};

// Get documents that have expired or will expire soon.
export const getExpiringEmployeeDocuments = async (
  connection: PrismaClient,
  days: number
) => {
  if (!Number.isInteger(days) || days < 0) {
    throw new Error("Days must be a non-negative integer");
  }

  const today = new Date();

  const expiryLimit = new Date();
  expiryLimit.setDate(expiryLimit.getDate() + days);

  const documents = await connection.employeeDocument.findMany({
    where: {
      status: "active",
      expiryDate: {
        not: null,
        lte: expiryLimit
      }
    },
    orderBy: {
      expiryDate: "asc"
    }
  });

  // Prisma does not populate MongoDB references.
  // Fetch the matching employees separately.
  const employeeIds = [
    ...new Set(documents.map((document) => document.employeeId))
  ];

  const employees = await connection.employee.findMany({
    where: {
      id: {
        in: employeeIds
      }
    },
    select: {
      id: true,
      employeeNumber: true,
      firstName: true,
      lastName: true,
      email: true
    }
  });

  const employeeMap = new Map(
    employees.map((employee) => [employee.id, employee])
  );

  return documents.map((document) => {
    const expiryDate = document.expiryDate;

    return {
      id: document.id,
      employeeId: employeeMap.get(document.employeeId) ?? null,
      documentType: document.documentType,
      documentName: document.documentName,
      originalName: document.originalName,
      mimeType: document.mimeType,
      fileSize: document.fileSize,
      expiryDate: document.expiryDate,
      uploadedBy: document.uploadedBy,
      status: document.status,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      expiryStatus:
        expiryDate && expiryDate < today
          ? "EXPIRED"
          : "EXPIRING_SOON"
    };
  });
};
