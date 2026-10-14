/**
 * Zod validation schemas for server actions and API endpoints.
 * Provides centralized input validation with detailed error messages.
 */

import { z } from 'zod'

// ── Common Validators ────────────────────────────────────────

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const UuidSchema = z.string().regex(uuidRegex, 'Invalid UUID format')
const EmailSchema = z.string().email('Invalid email address')
const NonEmptyStringSchema = z.string().trim().min(1, 'This field is required')

// ── Course Validation Schemas ────────────────────────────────

export const CreateCourseSchema = z.object({
  code: NonEmptyStringSchema.max(50, 'Course code must be less than 50 characters'),
  title: NonEmptyStringSchema.max(200, 'Course title must be less than 200 characters'),
  description: NonEmptyStringSchema.max(2000, 'Description must be less than 2000 characters'),
  category: z.string().trim().max(100).optional().or(z.literal('')),
  isMandatory: z.boolean().default(false),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
  defaultDeadlineDays: z.number().int().positive().nullable().optional(),
  certificateExpiryDays: z.number().int().positive().nullable().optional(),
})

export const UpdateCourseSchema = CreateCourseSchema.partial()

export const CourseIdSchema = z.object({
  courseId: UuidSchema,
})

// ── Module Validation Schemas ────────────────────────────────

export const CreateModuleSchema = z.object({
  courseId: UuidSchema,
  title: NonEmptyStringSchema.max(200, 'Module title must be less than 200 characters'),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const UpdateModuleSchema = CreateModuleSchema.partial()

export const ModuleIdSchema = z.object({
  moduleId: UuidSchema,
})

// ── Lesson Validation Schemas ────────────────────────────────

export const CreateLessonSchema = z.object({
  moduleId: UuidSchema,
  title: NonEmptyStringSchema.max(200, 'Lesson title must be less than 200 characters'),
  lessonType: z.enum(['VIDEO', 'READING', 'SLIDE_DECK', 'DOCUMENT', 'SMART_DECK']),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  summary: z.string().trim().max(500).optional().or(z.literal('')),
  contentBody: z.string().optional(),
  slideDeckUrl: z.string().url('Invalid URL format').optional().or(z.literal('')),
  resourceUrl: z.string().url('Invalid URL format').optional().or(z.literal('')),
  streamVideoUrl: z.string().url('Invalid URL format').optional().or(z.literal('')),
  streamEmbedUrl: z.string().url('Invalid URL format').optional().or(z.literal('')),
  streamVideoId: z.string().max(100).optional(),
  durationMinutes: z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().nonnegative().default(0),
  isRequired: z.boolean().default(true),
})

export const UpdateLessonSchema = CreateLessonSchema.partial()

export const LessonIdSchema = z.object({
  lessonId: UuidSchema,
})

// ── Assessment Validation Schemas ───────────────────────────

export const AssessmentStageSchema = z.enum(['PRE_TEST', 'POST_TEST', 'MODULE_QUIZ'])

export const CreateAssessmentSchema = z.object({
  courseId: UuidSchema,
  moduleId: UuidSchema.nullable().optional(),
  stage: AssessmentStageSchema.default('MODULE_QUIZ'),
  title: NonEmptyStringSchema.max(200, 'Assessment title must be less than 200 characters'),
  instructions: z.string().trim().max(2000).optional().or(z.literal('')),
  passScore: z.number().int().min(0).max(100, 'Pass score must be between 0 and 100'),
  maxAttempts: z.number().int().positive().nullable().optional(),
})

export const UpdateAssessmentSchema = CreateAssessmentSchema.partial()

export const AssessmentQuestionSchema = z.object({
  questionText: NonEmptyStringSchema.max(1000, 'Question text must be less than 1000 characters'),
  questionType: z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER']).default('MULTIPLE_CHOICE'),
  answerOptions: z.array(NonEmptyStringSchema).min(2, 'At least 2 answer options required'),
  correctAnswer: NonEmptyStringSchema,
  explanation: z.string().trim().max(500).optional().or(z.literal('')),
  sortOrder: z.number().int().nonnegative().default(0),
})

export const SubmitAssessmentAttemptSchema = z.object({
  assessmentId: UuidSchema,
  courseId: UuidSchema,
  answers: z.array(z.object({
    questionId: UuidSchema,
    selectedAnswer: NonEmptyStringSchema,
  })).min(1, 'At least one answer required'),
})

// ── Assignment Validation Schemas ───────────────────────────

export const AssignCourseToUserSchema = z.object({
  courseId: UuidSchema,
  userId: UuidSchema,
  assignedById: UuidSchema,
  mandatory: z.boolean().default(true),
  dueAt: z.string().datetime().optional().or(z.literal('')),
})

export const BulkAssignCoursesSchema = z.object({
  courseId: UuidSchema,
  department: NonEmptyStringSchema,
  assignedById: UuidSchema,
  mandatory: z.boolean().default(true),
  defaultDeadlineDays: z.number().int().positive().nullable().optional(),
})

// ── Progress Tracking Schemas ───────────────────────────────

export const MarkLessonProgressSchema = z.object({
  lessonId: UuidSchema,
  courseId: UuidSchema,
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']),
  watchSeconds: z.number().int().nonnegative().optional(),
})

export const CompleteLessonSchema = z.object({
  lessonId: UuidSchema,
  courseId: UuidSchema,
  watchSeconds: z.number().int().nonnegative(),
})

// ── Certificate Schemas ──────────────────────────────────────

export const RevokeCertificateSchema = z.object({
  certificateId: UuidSchema,
  reason: z.string().trim().max(500).optional().or(z.literal('')),
})

// ── User Management Schemas ─────────────────────────────────

export const CreateUserSchema = z.object({
  employeeId: z.string().trim().max(50).optional().or(z.literal('')),
  name: NonEmptyStringSchema.max(200, 'Name must be less than 200 characters'),
  email: EmailSchema,
  role: z.enum(['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR']),
  department: z.string().trim().max(100).optional().or(z.literal('')),
  managerId: UuidSchema.nullable().optional(),
})

export const UpdateUserSchema = CreateUserSchema.partial()

export const UserIdSchema = z.object({
  userId: UuidSchema,
})

// ── Authentication Schemas ──────────────────────────────────

export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const RegisterSchema = CreateUserSchema.extend({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})

// ── Pagination Schema ────────────────────────────────────────

export const PaginationSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

// ── Search Schema ────────────────────────────────────────────

export const SearchSchema = z.object({
  query: z.string().trim().max(200).optional(),
  filters: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
})

// ── Type Exports ────────────────────────────────────────────

export type CreateCourseInput = z.infer<typeof CreateCourseSchema>
export type UpdateCourseInput = z.infer<typeof UpdateCourseSchema>
export type CreateModuleInput = z.infer<typeof CreateModuleSchema>
export type CreateLessonInput = z.infer<typeof CreateLessonSchema>
export type UpdateLessonInput = z.infer<typeof UpdateLessonSchema>
export type CreateAssessmentInput = z.infer<typeof CreateAssessmentSchema>
export type SubmitAssessmentAttemptInput = z.infer<typeof SubmitAssessmentAttemptSchema>
export type AssignCourseToUserInput = z.infer<typeof AssignCourseToUserSchema>
export type MarkLessonProgressInput = z.infer<typeof MarkLessonProgressSchema>
export type CreateUserInput = z.infer<typeof CreateUserSchema>
export type LoginInput = z.infer<typeof LoginSchema>

// ── Validation Helper ────────────────────────────────────────

/**
 * Validates input data against a schema and returns parsed data or throws error.
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns Parsed and validated data
 * @throws Error with validation details if validation fails
 */
export function validateInput<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data)
  if (!result.success) {
    const errors = result.error.issues.map(e => ({
      field: e.path.join('.') || 'root',
      message: e.message,
    }))
    throw new Error(`Validation failed: ${JSON.stringify(errors)}`)
  }
  return result.data
}
