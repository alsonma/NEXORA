/*
  Warnings:

  - A unique constraint covering the columns `[tenantId,employeeId]` on the table `Invitation` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Invitation_tenantId_employeeId_status_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_tenantId_employeeId_key" ON "Invitation"("tenantId", "employeeId");
