CREATE TYPE "SessionDeliveryProvider" AS ENUM ('JITSI', 'TEAMS', 'STREAM');

ALTER TYPE "TrainingSessionStatus" ADD VALUE IF NOT EXISTS 'LIVE';

ALTER TABLE "training_sessions"
  ADD COLUMN "deliveryProvider" "SessionDeliveryProvider" NOT NULL DEFAULT 'JITSI',
  ADD COLUMN "startedAt" TIMESTAMP(3),
  ADD COLUMN "completedAt" TIMESTAMP(3);

UPDATE "training_sessions"
SET "deliveryProvider" = CASE
  WHEN "teamsJoinUrl" ILIKE '%teams.microsoft.com%' THEN 'TEAMS'::"SessionDeliveryProvider"
  WHEN "liveStreamUrl" IS NOT NULL THEN 'STREAM'::"SessionDeliveryProvider"
  ELSE 'JITSI'::"SessionDeliveryProvider"
END;

-- Attendance credentials must not double as private room invitation codes.
UPDATE "training_sessions"
SET "attendanceCode" = 'NAF-ATT-' || upper(substr(replace("id"::text, '-', ''), 1, 10))
WHERE "attendanceCode" IS NULL
   OR ("inviteCode" IS NOT NULL AND "attendanceCode" = "inviteCode");

CREATE INDEX "training_sessions_status_startsAt_idx" ON "training_sessions"("status", "startsAt");
