/*
  Warnings:

  - A unique constraint covering the columns `[slug]` on the table `Teams` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `slug` to the `Teams` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Teams" ADD COLUMN     "ctftimeUrl" TEXT,
ADD COLUMN     "discord" TEXT,
ADD COLUMN     "github" TEXT,
ADD COLUMN     "slug" TEXT NOT NULL,
ADD COLUMN     "tagline" VARCHAR(160),
ADD COLUMN     "website" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Teams_slug_key" ON "Teams"("slug");

-- CreateIndex
CREATE INDEX "Teams_slug_idx" ON "Teams"("slug");
