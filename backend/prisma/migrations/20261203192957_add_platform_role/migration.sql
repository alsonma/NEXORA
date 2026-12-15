-- AlterTable
ALTER TABLE "User" ADD COLUMN     "platformRoleCode" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_platformRoleCode_fkey" FOREIGN KEY ("platformRoleCode") REFERENCES "Role"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
