/*
  Warnings:

  - The `skills` column on the `userProfile` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "HackerLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- AlterTable
ALTER TABLE "userProfile" ADD COLUMN     "blog" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "ctftime" TEXT,
ADD COLUMN     "discord" TEXT,
ADD COLUMN     "github" TEXT,
ADD COLUMN     "hackthebox" TEXT,
ADD COLUMN     "headline" TEXT,
ADD COLUMN     "interests" TEXT[],
ADD COLUMN     "level" "HackerLevel" DEFAULT 'BEGINNER',
ADD COLUMN     "linkedin" TEXT,
ADD COLUMN     "timezone" TEXT,
ADD COLUMN     "tools" TEXT[],
ADD COLUMN     "tryhackme" TEXT,
ADD COLUMN     "twitter" TEXT,
ADD COLUMN     "website" TEXT,
DROP COLUMN "skills",
ADD COLUMN     "skills" TEXT[];

-- CreateTable
CREATE TABLE "TeamJoin" (
    "id" TEXT NOT NULL,
    "status" "RequestType" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expireDate" TIMESTAMP(3) NOT NULL,
    "teamId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,

    CONSTRAINT "TeamJoin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeamJoin_teamId_senderId_key" ON "TeamJoin"("teamId", "senderId");

-- AddForeignKey
ALTER TABLE "TeamJoin" ADD CONSTRAINT "TeamJoin_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamJoin" ADD CONSTRAINT "TeamJoin_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
