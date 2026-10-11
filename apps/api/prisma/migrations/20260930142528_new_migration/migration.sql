/*
  Warnings:

  - Made the column `bio` on table `Teams` required. This step will fail if there are existing NULL values in that column.
  - Made the column `name` on table `Teams` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Teams" ALTER COLUMN "bio" SET NOT NULL,
ALTER COLUMN "name" SET NOT NULL;
