-- Enable pgvector before creating RAGEmbedding
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateEnum
CREATE TYPE "RAGDocumentSourceType" AS ENUM ('FILE', 'URL', 'TEXT');

-- CreateEnum
CREATE TYPE "RAGDocumentStatus" AS ENUM ('UPLOADED', 'PROCESSING', 'READY', 'FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "RAGVersionStatus" AS ENUM ('PENDING', 'EXTRACTING', 'CHUNKING', 'EMBEDDING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "RAGIngestionJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RAGDocumentVisibility" AS ENUM ('TENANT', 'RESTRICTED');

-- CreateEnum
CREATE TYPE "RAGPrincipalType" AS ENUM ('USER', 'ROLE', 'DEPARTMENT');

-- CreateEnum
CREATE TYPE "RAGAccessPermission" AS ENUM ('READ', 'MANAGE');

-- CreateEnum
CREATE TYPE "RAGQueryStatus" AS ENUM ('SUCCEEDED', 'FAILED');

-- AlterTable
ALTER TABLE "Employee" ALTER COLUMN "branchId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "RAGDocument" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "sourceType" "RAGDocumentSourceType" NOT NULL,
    "sourceUrl" TEXT,
    "originalFileName" VARCHAR(500),
    "mimeType" VARCHAR(255),
    "fileSizeBytes" BIGINT,
    "storageKey" VARCHAR(1000),
    "visibility" "RAGDocumentVisibility" NOT NULL DEFAULT 'RESTRICTED',
    "status" "RAGDocumentStatus" NOT NULL DEFAULT 'UPLOADED',
    "uploadedByUserId" VARCHAR(191) NOT NULL,
    "updatedByUserId" VARCHAR(191),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "RAGDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RAGDocumentVersion" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "storageKey" VARCHAR(1000),
    "extractedTextStorageKey" VARCHAR(1000),
    "originalFileName" VARCHAR(500),
    "mimeType" VARCHAR(255),
    "fileSizeBytes" BIGINT,
    "checksum" VARCHAR(128),
    "pageCount" INTEGER,
    "language" VARCHAR(32),
    "status" "RAGVersionStatus" NOT NULL DEFAULT 'PENDING',
    "extractionMetadata" JSONB,
    "errorMessage" TEXT,
    "createdByUserId" VARCHAR(191) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RAGDocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RAGDocumentChunk" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "tokenCount" INTEGER,
    "pageNumber" INTEGER,
    "sectionTitle" VARCHAR(500),
    "characterStart" INTEGER,
    "characterEnd" INTEGER,
    "chunkingProfile" VARCHAR(100),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RAGDocumentChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RAGEmbedding" (
    "id" TEXT NOT NULL,
    "chunkId" TEXT NOT NULL,
    "provider" VARCHAR(100) NOT NULL,
    "model" VARCHAR(200) NOT NULL,
    "modelVersion" VARCHAR(100) NOT NULL DEFAULT 'default',
    "dimensions" INTEGER NOT NULL,
    "embedding" vector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RAGEmbedding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RAGAccessPolicy" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "principalType" "RAGPrincipalType" NOT NULL,
    "principalId" VARCHAR(191) NOT NULL,
    "permission" "RAGAccessPermission" NOT NULL DEFAULT 'READ',
    "grantedByUserId" VARCHAR(191) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RAGAccessPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RAGIngestionJob" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "status" "RAGIngestionJobStatus" NOT NULL DEFAULT 'QUEUED',
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "requestedByUserId" VARCHAR(191) NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RAGIngestionJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RAGQueryLog" (
    "id" TEXT NOT NULL,
    "userId" VARCHAR(191) NOT NULL,
    "queryText" TEXT,
    "responseText" TEXT,
    "embeddingProvider" VARCHAR(100),
    "embeddingModel" VARCHAR(200),
    "llmProvider" VARCHAR(100),
    "llmModel" VARCHAR(200),
    "retrievedChunkIds" JSONB,
    "latencyMs" INTEGER,
    "status" "RAGQueryStatus" NOT NULL DEFAULT 'SUCCEEDED',
    "failureReason" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RAGQueryLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RAGDocument_status_createdAt_idx" ON "RAGDocument"("status", "createdAt");

-- CreateIndex
CREATE INDEX "RAGDocument_sourceType_createdAt_idx" ON "RAGDocument"("sourceType", "createdAt");

-- CreateIndex
CREATE INDEX "RAGDocument_uploadedByUserId_createdAt_idx" ON "RAGDocument"("uploadedByUserId", "createdAt");

-- CreateIndex
CREATE INDEX "RAGDocument_visibility_status_idx" ON "RAGDocument"("visibility", "status");

-- CreateIndex
CREATE INDEX "RAGDocumentVersion_documentId_status_idx" ON "RAGDocumentVersion"("documentId", "status");

-- CreateIndex
CREATE INDEX "RAGDocumentVersion_checksum_idx" ON "RAGDocumentVersion"("checksum");

-- CreateIndex
CREATE UNIQUE INDEX "RAGDocumentVersion_documentId_versionNumber_key" ON "RAGDocumentVersion"("documentId", "versionNumber");

-- CreateIndex
CREATE INDEX "RAGDocumentChunk_versionId_chunkIndex_idx" ON "RAGDocumentChunk"("versionId", "chunkIndex");

-- CreateIndex
CREATE UNIQUE INDEX "RAGDocumentChunk_versionId_chunkIndex_key" ON "RAGDocumentChunk"("versionId", "chunkIndex");

-- CreateIndex
CREATE INDEX "RAGEmbedding_provider_model_dimensions_idx" ON "RAGEmbedding"("provider", "model", "dimensions");

-- CreateIndex
CREATE INDEX "RAGEmbedding_chunkId_idx" ON "RAGEmbedding"("chunkId");

-- CreateIndex
CREATE UNIQUE INDEX "RAGEmbedding_chunkId_provider_model_modelVersion_key" ON "RAGEmbedding"("chunkId", "provider", "model", "modelVersion");

-- CreateIndex
CREATE INDEX "RAGAccessPolicy_principalType_principalId_permission_idx" ON "RAGAccessPolicy"("principalType", "principalId", "permission");

-- CreateIndex
CREATE INDEX "RAGAccessPolicy_documentId_permission_idx" ON "RAGAccessPolicy"("documentId", "permission");

-- CreateIndex
CREATE UNIQUE INDEX "RAGAccessPolicy_documentId_principalType_principalId_permis_key" ON "RAGAccessPolicy"("documentId", "principalType", "principalId", "permission");

-- CreateIndex
CREATE INDEX "RAGIngestionJob_status_createdAt_idx" ON "RAGIngestionJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "RAGIngestionJob_versionId_createdAt_idx" ON "RAGIngestionJob"("versionId", "createdAt");

-- CreateIndex
CREATE INDEX "RAGQueryLog_userId_createdAt_idx" ON "RAGQueryLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "RAGQueryLog_status_createdAt_idx" ON "RAGQueryLog"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "RAGDocumentVersion" ADD CONSTRAINT "RAGDocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "RAGDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RAGDocumentChunk" ADD CONSTRAINT "RAGDocumentChunk_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "RAGDocumentVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RAGEmbedding" ADD CONSTRAINT "RAGEmbedding_chunkId_fkey" FOREIGN KEY ("chunkId") REFERENCES "RAGDocumentChunk"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RAGAccessPolicy" ADD CONSTRAINT "RAGAccessPolicy_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "RAGDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RAGIngestionJob" ADD CONSTRAINT "RAGIngestionJob_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "RAGDocumentVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
