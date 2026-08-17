-- AlterEnum: Add new values to CourseStatus (already done in previous migrations if needed)
-- Add new enums: CourseVisibility, extended LessonType, AssessmentStage

-- CreateEnum: CourseVisibility
CREATE TYPE "CourseVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- Extend Enum: LessonType (PostgreSQL 10+ supports adding enum values)
ALTER TYPE "LessonType" ADD VALUE IF NOT EXISTS 'READING';
ALTER TYPE "LessonType" ADD VALUE IF NOT EXISTS 'SLIDE_DECK';
ALTER TYPE "LessonType" ADD VALUE IF NOT EXISTS 'SMART_DECK';

-- CreateEnum: AssessmentStage
CREATE TYPE "AssessmentStage" AS ENUM ('PRE_TEST', 'POST_TEST', 'MODULE_QUIZ');

-- AlterTable: courses - add new fields
ALTER TABLE "courses" 
  ADD COLUMN IF NOT EXISTS "isMandatory" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "visibility" "CourseVisibility" NOT NULL DEFAULT 'PUBLIC',
  ADD COLUMN IF NOT EXISTS "defaultDeadlineDays" INTEGER,
  ADD COLUMN IF NOT EXISTS "certificateExpiryDays" INTEGER;

-- AlterTable: lessons - add new fields
ALTER TABLE "lessons" 
  ADD COLUMN IF NOT EXISTS "contentBody" TEXT,
  ADD COLUMN IF NOT EXISTS "slideDeckUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "resourceUrl" TEXT;

-- AlterTable: assessments - add new fields
ALTER TABLE "assessments" 
  ADD COLUMN IF NOT EXISTS "moduleId" UUID,
  ADD COLUMN IF NOT EXISTS "stage" "AssessmentStage" NOT NULL DEFAULT 'MODULE_QUIZ';

-- CreateIndex: assessments
CREATE INDEX IF NOT EXISTS "assessments_stage_idx" ON "assessments"("stage");
CREATE INDEX IF NOT EXISTS "assessments_moduleId_idx" ON "assessments"("moduleId");
