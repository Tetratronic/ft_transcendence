-- AlterTable
ALTER TABLE "User"
ADD COLUMN "twoFactorLastUsedStep" INTEGER,
ADD COLUMN "twoFactorAttemptCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "twoFactorAttemptStart" TIMESTAMP(3),
ADD COLUMN "twoFactorFailures" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "twoFactorLockedUntil" TIMESTAMP(3);
