-- AlterTable
ALTER TABLE "Teams" ALTER COLUMN "bio" DROP NOT NULL,
ALTER COLUMN "category" DROP NOT NULL,
ALTER COLUMN "name" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Teams_Owner_id_idx" ON "Teams"("Owner_id");
