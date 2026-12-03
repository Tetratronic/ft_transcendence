-- DropForeignKey
ALTER TABLE "Post" DROP CONSTRAINT "Post_teamId_fkey";

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
