CREATE TYPE "EmailNotificationStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED');

CREATE TABLE "learning_streaks" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "currentStreak" INTEGER NOT NULL DEFAULT 0,
  "longestStreak" INTEGER NOT NULL DEFAULT 0,
  "lastActivityDate" TIMESTAMP(3),
  "lastEmailQueuedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "learning_streaks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "email_notifications" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "recipientEmail" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" "EmailNotificationStatus" NOT NULL DEFAULT 'QUEUED',
  "metadata" JSONB,
  "queuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" TIMESTAMP(3),
  "failedAt" TIMESTAMP(3),
  "failureReason" TEXT,
  CONSTRAINT "email_notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "learning_streaks_userId_key" ON "learning_streaks"("userId");
CREATE INDEX "learning_streaks_lastActivityDate_idx" ON "learning_streaks"("lastActivityDate");
CREATE INDEX "email_notifications_status_queuedAt_idx" ON "email_notifications"("status", "queuedAt");
CREATE INDEX "email_notifications_userId_queuedAt_idx" ON "email_notifications"("userId", "queuedAt");

ALTER TABLE "learning_streaks"
ADD CONSTRAINT "learning_streaks_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "email_notifications"
ADD CONSTRAINT "email_notifications_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
