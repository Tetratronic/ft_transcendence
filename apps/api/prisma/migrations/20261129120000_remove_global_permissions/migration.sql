ALTER TABLE "User"
    DROP COLUMN "role",
    DROP COLUMN "bannedAt",
    DROP COLUMN "banReason";

DROP TYPE "GlobalRole";
