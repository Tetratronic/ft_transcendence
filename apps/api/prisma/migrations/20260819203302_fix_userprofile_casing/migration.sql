/*
  Warnings:

  - You are about to drop the column `Email` on the `userProfile` table. All the data in the column will be lost.
  - You are about to drop the column `Skills` on the `userProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "userProfile" DROP COLUMN "Email",
DROP COLUMN "Skills",
ADD COLUMN     "email" TEXT,
ADD COLUMN     "skills" TEXT;
