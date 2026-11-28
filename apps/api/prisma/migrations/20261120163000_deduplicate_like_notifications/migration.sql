BEGIN;

ALTER TABLE "Notification" ADD COLUMN "likedPostId" TEXT;

-- Existing like notifications stored the post ID only in the link.
UPDATE "Notification"
SET "likedPostId" = substring("href" FROM '^/dashboard/posts/([^/]+)$')
WHERE "text" = 'liked your post.';

-- Keep a read copy if one exists, otherwise keep the first unread copy.
WITH ranked AS (
    SELECT "id", row_number() OVER (
        PARTITION BY "recipientId", "actorId", "likedPostId"
        ORDER BY "read" DESC, "createdAt", "id"
    ) AS position
    FROM "Notification"
    WHERE "likedPostId" IS NOT NULL
)
DELETE FROM "Notification" USING ranked
WHERE "Notification"."id" = ranked."id" AND ranked.position > 1;

CREATE UNIQUE INDEX "Notification_recipientId_actorId_likedPostId_key"
ON "Notification" ("recipientId", "actorId", "likedPostId");

COMMIT;
