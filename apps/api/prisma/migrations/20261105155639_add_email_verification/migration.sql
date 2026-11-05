/*
  Warnings:

  - A unique constraint covering the columns `[emailverificationTokenHash]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailVerificationExpiresAt" TIMESTAMP(3),
ADD COLUMN     "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "emailverificationTokenHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_emailverificationTokenHash_key" ON "User"("emailverificationTokenHash");
