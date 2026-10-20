/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `userProfile` will be added. If there are existing duplicate values, this will fail.
  - Made the column `name` on table `userProfile` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "userProfile" ALTER COLUMN "name" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "userProfile_name_key" ON "userProfile"("name");
