-- AlterTable
ALTER TABLE "Product"
ADD COLUMN "armsoftId" INTEGER,
ADD COLUMN "armsoftStock" INTEGER,
ADD COLUMN "armsoftSyncedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ArmsoftSyncRun" (
    "id" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "checkedCount" INTEGER NOT NULL DEFAULT 0,
    "matchedCount" INTEGER NOT NULL DEFAULT 0,
    "updatedCount" INTEGER NOT NULL DEFAULT 0,
    "missingCount" INTEGER NOT NULL DEFAULT 0,
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArmsoftSyncRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ArmsoftSyncRun_createdAt_idx" ON "ArmsoftSyncRun"("createdAt");
