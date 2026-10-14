-- CreateEnum: QuestionType
CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER');

-- AlterTable: assessment_questions
-- Convert questionType from string to QuestionType enum, normalizing existing string values
ALTER TABLE "assessment_questions" 
  ALTER COLUMN "questionType" DROP DEFAULT,
  ALTER COLUMN "questionType" TYPE "QuestionType" USING (
    CASE 
      WHEN UPPER("questionType") = 'TRUE_FALSE' THEN 'TRUE_FALSE'::"QuestionType"
      WHEN UPPER("questionType") = 'SHORT_ANSWER' THEN 'SHORT_ANSWER'::"QuestionType"
      ELSE 'MULTIPLE_CHOICE'::"QuestionType"
    END
  ),
  ALTER COLUMN "questionType" SET DEFAULT 'MULTIPLE_CHOICE'::"QuestionType";
