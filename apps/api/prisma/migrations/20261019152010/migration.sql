/*
  Warnings:

  - The values [PENDING] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `TeamName` on the `TeamJoin` table. All the data in the column will be lost.
  - You are about to drop the column `senderName` on the `TeamJoin` table. All the data in the column will be lost.
  - Made the column `status` on table `TeamJoin` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum
ALTER TYPE "RequestType" ADD VALUE 'CANCELED';

-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('USER', 'OWNER', 'ADMIN');
ALTER TABLE "public"."TeamMember" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "TeamMember" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "TeamMember" ALTER COLUMN "role" SET DEFAULT 'USER';
COMMIT;

-- AlterTable
ALTER TABLE "TeamJoin" DROP COLUMN "TeamName",
DROP COLUMN "senderName",
ALTER COLUMN "status" SET NOT NULL;
