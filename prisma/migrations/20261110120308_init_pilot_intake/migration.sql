-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('submitted', 'in_review', 'contacted', 'accepted', 'rejected');

-- CreateEnum
CREATE TYPE "ExportFormat" AS ENUM ('csv', 'xlsx');

-- CreateTable
CREATE TABLE "PilotApplication" (
    "id" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'submitted',
    "clinicName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactRole" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "website" TEXT,
    "city" TEXT,
    "country" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PilotApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExportEvent" (
    "id" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "format" "ExportFormat" NOT NULL,
    "filterContext" JSONB NOT NULL,
    "recordCount" INTEGER NOT NULL,
    "actorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExportEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PilotApplication_submittedAt_idx" ON "PilotApplication"("submittedAt");

-- CreateIndex
CREATE INDEX "PilotApplication_status_submittedAt_idx" ON "PilotApplication"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "PilotApplication_email_idx" ON "PilotApplication"("email");

-- CreateIndex
CREATE INDEX "ExportEvent_generatedAt_idx" ON "ExportEvent"("generatedAt");

-- CreateIndex
CREATE INDEX "ExportEvent_actorId_generatedAt_idx" ON "ExportEvent"("actorId", "generatedAt");
