-- Reconcile production databases that predate Prisma migration tracking.
-- This migration is deliberately idempotent so environments that already
-- received some of these schema changes can safely apply it as well.

-- Complete the credential backfill from the original password migration.
INSERT INTO "password_credentials" ("userId", "email", "salt", "passwordHash", "createdAt", "updatedAt", "lastChangedAt")
SELECT DISTINCT ON (mt."userId")
  mt."userId",
  lower(mt."email"),
  split_part(mt."token", ':', 2),
  split_part(mt."token", ':', 3),
  mt."createdAt",
  CURRENT_TIMESTAMP,
  mt."createdAt"
FROM "magic_tokens" mt
WHERE mt."userId" IS NOT NULL
  AND mt."token" LIKE 'pwd:%'
  AND split_part(mt."token", ':', 2) <> ''
  AND split_part(mt."token", ':', 3) <> ''
ON CONFLICT ("userId") DO NOTHING;

INSERT INTO "password_credentials" ("userId", "email", "salt", "passwordHash", "createdAt", "updatedAt", "lastChangedAt")
SELECT
  u."id",
  lower(u."email"),
  split_part(u."employeeId", ':', 2),
  split_part(u."employeeId", ':', 3),
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "users" u
WHERE u."employeeId" LIKE 'pwd:%'
  AND split_part(u."employeeId", ':', 2) <> ''
  AND split_part(u."employeeId", ':', 3) <> ''
ON CONFLICT ("userId") DO NOTHING;

-- Apply the question type conversion if it has not already been applied.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'QuestionType'
  ) THEN
    CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER');
  END IF;
END $$;

DO $$
DECLARE
  question_type_oid oid;
BEGIN
  SELECT a.atttypid INTO question_type_oid
  FROM pg_attribute a
  WHERE a.attrelid = 'public.assessment_questions'::regclass
    AND a.attname = 'questionType'
    AND NOT a.attisdropped;

  IF question_type_oid IS NULL THEN
    RAISE EXCEPTION 'assessment_questions.questionType is missing';
  ELSIF question_type_oid <> 'public."QuestionType"'::regtype THEN
    ALTER TABLE "assessment_questions" ALTER COLUMN "questionType" DROP DEFAULT;
    ALTER TABLE "assessment_questions"
      ALTER COLUMN "questionType" TYPE "QuestionType" USING (
        CASE
          WHEN UPPER("questionType"::text) = 'TRUE_FALSE' THEN 'TRUE_FALSE'::"QuestionType"
          WHEN UPPER("questionType"::text) = 'SHORT_ANSWER' THEN 'SHORT_ANSWER'::"QuestionType"
          ELSE 'MULTIPLE_CHOICE'::"QuestionType"
        END
      );
  END IF;

  ALTER TABLE "assessment_questions"
    ALTER COLUMN "questionType" SET DEFAULT 'MULTIPLE_CHOICE'::"QuestionType";
END $$;

-- Add the session columns that were introduced in the application schema
-- before the live_session_operations migration began relying on them.
ALTER TABLE "training_sessions"
  ADD COLUMN IF NOT EXISTS "visibility" "CourseVisibility" NOT NULL DEFAULT 'PUBLIC',
  ADD COLUMN IF NOT EXISTS "inviteCode" TEXT,
  ADD COLUMN IF NOT EXISTS "maxParticipants" INTEGER,
  ADD COLUMN IF NOT EXISTS "liveStreamUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "joinUrl" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'SessionDeliveryProvider'
  ) THEN
    CREATE TYPE "SessionDeliveryProvider" AS ENUM ('JITSI', 'TEAMS', 'STREAM');
  END IF;
END $$;

ALTER TYPE "TrainingSessionStatus" ADD VALUE IF NOT EXISTS 'LIVE';

ALTER TABLE "training_sessions"
  ADD COLUMN IF NOT EXISTS "deliveryProvider" "SessionDeliveryProvider" NOT NULL DEFAULT 'JITSI',
  ADD COLUMN IF NOT EXISTS "startedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);

UPDATE "training_sessions"
SET "deliveryProvider" = CASE
  WHEN "teamsJoinUrl" ILIKE '%teams.microsoft.com%' THEN 'TEAMS'::"SessionDeliveryProvider"
  WHEN "liveStreamUrl" IS NOT NULL THEN 'STREAM'::"SessionDeliveryProvider"
  ELSE 'JITSI'::"SessionDeliveryProvider"
END
WHERE "deliveryProvider" = 'JITSI';

UPDATE "training_sessions"
SET "attendanceCode" = 'NAF-ATT-' || upper(substr(replace("id"::text, '-', ''), 1, 10))
WHERE "attendanceCode" IS NULL
   OR ("inviteCode" IS NOT NULL AND "attendanceCode" = "inviteCode");

-- Add course discussion and private invitation records from the current model.
CREATE TABLE IF NOT EXISTS "lesson_comments" (
  "id" UUID NOT NULL,
  "lessonId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "authorName" TEXT NOT NULL,
  "authorRole" TEXT,
  "authorDept" TEXT,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "lesson_comments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "training_session_comments" (
  "id" UUID NOT NULL,
  "sessionId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "authorName" TEXT NOT NULL,
  "authorRole" TEXT,
  "authorDept" TEXT,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "training_session_comments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "training_session_invitations" (
  "id" UUID NOT NULL,
  "sessionId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "inviteCode" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'INVITED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "training_session_invitations_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lesson_comments_lessonId_fkey' AND conrelid = 'public.lesson_comments'::regclass) THEN
    ALTER TABLE "lesson_comments" ADD CONSTRAINT "lesson_comments_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'lesson_comments_userId_fkey' AND conrelid = 'public.lesson_comments'::regclass) THEN
    ALTER TABLE "lesson_comments" ADD CONSTRAINT "lesson_comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'training_session_comments_sessionId_fkey' AND conrelid = 'public.training_session_comments'::regclass) THEN
    ALTER TABLE "training_session_comments" ADD CONSTRAINT "training_session_comments_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'training_session_comments_userId_fkey' AND conrelid = 'public.training_session_comments'::regclass) THEN
    ALTER TABLE "training_session_comments" ADD CONSTRAINT "training_session_comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'training_session_invitations_sessionId_fkey' AND conrelid = 'public.training_session_invitations'::regclass) THEN
    ALTER TABLE "training_session_invitations" ADD CONSTRAINT "training_session_invitations_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'training_session_invitations_userId_fkey' AND conrelid = 'public.training_session_invitations'::regclass) THEN
    ALTER TABLE "training_session_invitations" ADD CONSTRAINT "training_session_invitations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "lesson_comments_lessonId_createdAt_idx" ON "lesson_comments"("lessonId", "createdAt");
CREATE INDEX IF NOT EXISTS "lesson_comments_userId_idx" ON "lesson_comments"("userId");
CREATE INDEX IF NOT EXISTS "training_session_comments_sessionId_createdAt_idx" ON "training_session_comments"("sessionId", "createdAt");
CREATE INDEX IF NOT EXISTS "training_session_comments_userId_idx" ON "training_session_comments"("userId");
CREATE INDEX IF NOT EXISTS "training_session_invitations_sessionId_idx" ON "training_session_invitations"("sessionId");
CREATE INDEX IF NOT EXISTS "training_session_invitations_userId_idx" ON "training_session_invitations"("userId");
CREATE INDEX IF NOT EXISTS "training_session_invitations_inviteCode_idx" ON "training_session_invitations"("inviteCode");
CREATE UNIQUE INDEX IF NOT EXISTS "training_session_invitations_sessionId_userId_key" ON "training_session_invitations"("sessionId", "userId");
CREATE INDEX IF NOT EXISTS "training_sessions_status_startsAt_idx" ON "training_sessions"("status", "startsAt");
CREATE INDEX IF NOT EXISTS "audit_logs_ipAddress_createdAt_idx" ON "audit_logs"("ipAddress", "createdAt");
CREATE INDEX IF NOT EXISTS "audit_logs_action_createdAt_idx" ON "audit_logs"("action", "createdAt");
CREATE INDEX IF NOT EXISTS "training_attendance_userId_idx" ON "training_attendance"("userId");
