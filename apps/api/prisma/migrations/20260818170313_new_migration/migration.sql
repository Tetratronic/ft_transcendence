-- CreateTable
CREATE TABLE "userProfile" (
    "id" TEXT NOT NULL,
    "Skills" TEXT,
    "bio" TEXT,
    "imageUrl" TEXT,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "id_user" TEXT NOT NULL,

    CONSTRAINT "userProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Teams" (
    "id" TEXT NOT NULL,
    "bio" TEXT,
    "imageUrl" TEXT,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMP(3) NOT NULL,
    "adminUser" TEXT NOT NULL,

    CONSTRAINT "Teams_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "userProfile_id_user_key" ON "userProfile"("id_user");

-- CreateIndex
CREATE UNIQUE INDEX "Teams_adminUser_key" ON "Teams"("adminUser");

-- AddForeignKey
ALTER TABLE "userProfile" ADD CONSTRAINT "userProfile_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
