-- Some development databases already have global roles from prisma db push.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'GlobalRole') THEN
    CREATE TYPE "GlobalRole" AS ENUM ('USER', 'MODERATOR', 'ADMIN', 'SUPERADMIN');
  END IF;
END $$;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "role" "GlobalRole" NOT NULL DEFAULT 'USER';
ALTER TABLE "User" ADD COLUMN "bannedAt" TIMESTAMP(3), ADD COLUMN "banReason" TEXT;
