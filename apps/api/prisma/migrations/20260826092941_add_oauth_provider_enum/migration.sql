/*
  Warnings:

  - You are about to drop the `_TeamMemberToTeams` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[User_id,team_id]` on the table `TeamMember` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `team_id` to the `TeamMember` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "_TeamMemberToTeams" DROP CONSTRAINT "_TeamMemberToTeams_A_fkey";

-- DropForeignKey
ALTER TABLE "_TeamMemberToTeams" DROP CONSTRAINT "_TeamMemberToTeams_B_fkey";

-- DropIndex
DROP INDEX "TeamMember_User_id_key";

-- AlterTable
ALTER TABLE "TeamMember" ADD COLUMN     "team_id" TEXT NOT NULL;

-- DropTable
DROP TABLE "_TeamMemberToTeams";

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_User_id_team_id_key" ON "TeamMember"("User_id", "team_id");

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "Teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_Owner_id_fkey" FOREIGN KEY ("Owner_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
