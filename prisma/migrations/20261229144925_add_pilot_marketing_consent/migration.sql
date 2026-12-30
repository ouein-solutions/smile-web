/*
  Warnings:

  - A unique constraint covering the columns `[marketingUnsubscribeId]` on the table `PilotApplication` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "PilotApplication" ADD COLUMN     "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "marketingConsentRecordedAt" TIMESTAMP(3),
ADD COLUMN     "marketingUnsubscribeId" TEXT,
ADD COLUMN     "marketingUnsubscribedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "PilotApplication_marketingUnsubscribeId_key" ON "PilotApplication"("marketingUnsubscribeId");
