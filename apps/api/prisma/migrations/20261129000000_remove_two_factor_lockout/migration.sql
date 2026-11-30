ALTER TABLE "User"
  DROP COLUMN "twoFactorAttemptCount",
  DROP COLUMN "twoFactorAttemptStart",
  DROP COLUMN "twoFactorFailures",
  DROP COLUMN "twoFactorLockedUntil";
