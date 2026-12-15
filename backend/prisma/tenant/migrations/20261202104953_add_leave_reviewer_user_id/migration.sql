-- AlterTable
ALTER TABLE "LeaveRequest" ADD COLUMN     "reviewedByUserId" TEXT;

-- CreateIndex
CREATE INDEX "LeaveRequest_reviewedByUserId_idx" ON "LeaveRequest"("reviewedByUserId");
