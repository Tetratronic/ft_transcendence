/*
  Warnings:

  - You are about to drop the column `receiver` on the `TeamInvitation` table. All the data in the column will be lost.
  - You are about to drop the column `senderName` on the `TeamInvitation` table. All the data in the column will be lost.
  - You are about to drop the column `teamName` on the `TeamInvitation` table. All the data in the column will be lost.
  - You are about to drop the column `expireDate` on the `TeamJoin` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `TeamInvitation` table without a default value. This is not possible if the table is not empty.
  - Made the column `status` on table `TeamInvitation` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `updatedAt` to the `TeamJoin` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "TeamInvitation" DROP CONSTRAINT "TeamInvitation_inviteeId_fkey";

-- DropForeignKey
ALTER TABLE "TeamInvitation" DROP CONSTRAINT "TeamInvitation_inviterId_fkey";

-- DropForeignKey
ALTER TABLE "TeamJoin" DROP CONSTRAINT "TeamJoin_senderId_fkey";

-- AlterTable
ALTER TABLE "TeamInvitation" DROP COLUMN "receiver",
DROP COLUMN "senderName",
DROP COLUMN "teamName",
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "status" SET NOT NULL;

-- AlterTable
ALTER TABLE "TeamJoin" DROP COLUMN "expireDate",
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE INDEX "TeamInvitation_inviteeId_status_idx" ON "TeamInvitation"("inviteeId", "status");

-- CreateIndex
CREATE INDEX "TeamInvitation_teamId_status_idx" ON "TeamInvitation"("teamId", "status");

-- CreateIndex
CREATE INDEX "TeamJoin_teamId_status_idx" ON "TeamJoin"("teamId", "status");

-- CreateIndex
CREATE INDEX "TeamJoin_senderId_idx" ON "TeamJoin"("senderId");

-- AddForeignKey
ALTER TABLE "TeamInvitation" ADD CONSTRAINT "TeamInvitation_inviterId_fkey" FOREIGN KEY ("inviterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamInvitation" ADD CONSTRAINT "TeamInvitation_inviteeId_fkey" FOREIGN KEY ("inviteeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamJoin" ADD CONSTRAINT "TeamJoin_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
