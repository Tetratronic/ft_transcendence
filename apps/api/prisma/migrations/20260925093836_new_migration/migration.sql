/*
  Warnings:

  - The `category` column on the `Teams` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Teams" ADD COLUMN     "country" TEXT,
ADD COLUMN     "ranking" TEXT,
ADD COLUMN     "requirement" TEXT,
ADD COLUMN     "status" BOOLEAN NOT NULL DEFAULT false,
DROP COLUMN "category",
ADD COLUMN     "category" TEXT[];

-- CreateIndex
CREATE INDEX "Teams_status_idx" ON "Teams"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Teams_category_name_key" ON "Teams"("category", "name");
