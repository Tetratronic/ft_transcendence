-- Promote existing superadmins before the role is removed.
UPDATE "User" SET "role" = 'ADMIN' WHERE "role" = 'SUPERADMIN';

-- Rebuild the enum without SUPERADMIN.
ALTER TYPE "GlobalRole" RENAME TO "GlobalRole_old";
CREATE TYPE "GlobalRole" AS ENUM ('USER', 'MODERATOR', 'ADMIN');
ALTER TABLE "User"
    ALTER COLUMN "role" DROP DEFAULT,
    ALTER COLUMN "role" TYPE "GlobalRole" USING ("role"::text::"GlobalRole"),
    ALTER COLUMN "role" SET DEFAULT 'USER';
DROP TYPE "GlobalRole_old";
