/*
  Warnings:

  - Added the required column `expireDate` to the `TeamJoin` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "TeamJoin" ADD COLUMN     "expireDate" TIMESTAMP(3) NOT NULL;
