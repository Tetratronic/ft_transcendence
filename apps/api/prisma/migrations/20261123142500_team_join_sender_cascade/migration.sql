-- DropForeignKey
ALTER TABLE "TeamJoin" DROP CONSTRAINT IF EXISTS "TeamJoin_senderId_fkey";

-- AddForeignKey
ALTER TABLE "TeamJoin" ADD CONSTRAINT "TeamJoin_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
