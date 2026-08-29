/*
  Warnings:

  - You are about to drop the column `adminUser` on the `Teams` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[Owner_id]` on the table `Teams` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[category,name]` on the table `Teams` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `Owner_id` to the `Teams` table without a default value. This is not possible if the table is not empty.
  - Added the required column `category` to the `Teams` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `Teams` table without a default value. This is not possible if the table is not empty.
  - Made the column `bio` on table `Teams` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'OWNER', 'ADMIN');

-- DropIndex
DROP INDEX "Teams_adminUser_key";

-- AlterTable
ALTER TABLE "Teams" DROP COLUMN "adminUser",
ADD COLUMN     "Owner_id" TEXT NOT NULL,
ADD COLUMN     "category" TEXT NOT NULL,
ADD COLUMN     "name" TEXT NOT NULL,
ALTER COLUMN "bio" SET NOT NULL;

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "User_id" TEXT NOT NULL,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_TeamMemberToTeams" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_TeamMemberToTeams_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_User_id_key" ON "TeamMember"("User_id");

-- CreateIndex
CREATE INDEX "_TeamMemberToTeams_B_index" ON "_TeamMemberToTeams"("B");

-- CreateIndex
CREATE UNIQUE INDEX "Teams_Owner_id_key" ON "Teams"("Owner_id");

-- CreateIndex
CREATE INDEX "Teams_id_idx" ON "Teams"("id");

-- CreateIndex
CREATE INDEX "Teams_name_idx" ON "Teams"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Teams_category_name_key" ON "Teams"("category", "name");

-- CreateIndex
CREATE INDEX "userProfile_id_id_user_imageUrl_name_idx" ON "userProfile"("id", "id_user", "imageUrl", "name");

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_User_id_fkey" FOREIGN KEY ("User_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TeamMemberToTeams" ADD CONSTRAINT "_TeamMemberToTeams_A_fkey" FOREIGN KEY ("A") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TeamMemberToTeams" ADD CONSTRAINT "_TeamMemberToTeams_B_fkey" FOREIGN KEY ("B") REFERENCES "Teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
