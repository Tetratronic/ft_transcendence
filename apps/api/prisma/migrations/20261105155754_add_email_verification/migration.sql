/*
  Warnings:

  - You are about to drop the column `emailverificationTokenHash` on the `User` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[emailVerificationTokenHash]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "User_emailverificationTokenHash_key";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "emailverificationTokenHash",
ADD COLUMN     "emailVerificationTokenHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_emailVerificationTokenHash_key" ON "User"("emailVerificationTokenHash");
