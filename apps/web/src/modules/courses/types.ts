export type StatusTone = 'neutral' | 'success' | 'warning' | 'info'

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type CourseVisibility = 'PUBLIC' | 'PRIVATE'

export type AssignmentStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'EXPIRED'

export type AssessmentStage = 'PRE_TEST' | 'POST_TEST' | 'MODULE_QUIZ'

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER'

export type LessonProgressState = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'

export type Course = {
  id: string
  code: string
  title: string
  description: string
  objectives: string[]
  category: string | null
  status: CourseStatus
  isMandatory: boolean
  visibility: CourseVisibility
  defaultDeadlineDays: number | null
  certificateExpiryDays: number | null
  createdById: string
  publishedAt: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export type CourseModule = {
  id: string
  courseId: string
  title: string
  description: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type LessonType = 'VIDEO' | 'READING' | 'SLIDE_DECK' | 'DOCUMENT' | 'SMART_DECK'

export type Lesson = {
  id: string
  moduleId: string
  title: string
  lessonType: LessonType
  description: string | null
  summary: string | null
  thumbnailUrl: string | null
  contentBody: string | null
  slideDeckUrl: string | null
  resourceUrl: string | null
  streamVideoUrl: string | null
  streamEmbedUrl: string | null
  streamVideoId: string | null
  durationMinutes: number | null
  sortOrder: number
  isRequired: boolean
  createdAt: string
  updatedAt: string
}

export type CourseAssignment = {
  id: string
  courseId: string
  userId: string
  assignedById: string
  mandatory: boolean
  dueAt: string | null
  assignedAt: string
  completedAt: string | null
  status: AssignmentStatus
  createdAt: string
  updatedAt: string
}

export type LessonProgress = {
  id: string
  userId: string
  lessonId: string
  status: LessonProgressState
  watchSeconds: number | null
  lastViewedAt: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type Assessment = {
  id: string
  courseId: string
  moduleId: string | null
  title: string
  instructions: string | null
  passScore: number
  maxAttempts: number | null
  stage: AssessmentStage
  questions: AssessmentQuestion[]
  createdAt: string
  updatedAt: string
}

export type AssessmentQuestion = {
  id: string
  questionText: string
  questionType: QuestionType
  answerOptions: string[]
  correctAnswer: string
  explanation: string | null
  sortOrder: number
}

export type AssessmentAttempt = {
  id: string
  assessmentId: string
  courseId: string
  userId: string
  attemptNumber: number
  score: number
  passed: boolean
  answers: AttemptAnswer[]
  submittedAt: string
  createdAt: string
}

export type AttemptAnswer = {
  questionId: string
  selectedAnswer: string
  isCorrect: boolean
}

export type Certificate = {
  id: string
  userId: string
  courseId: string
  certificateNumber: string
  verificationToken: string
  issuedAt: string
  expiresAt: string | null
  revokedAt: string | null
  revokedById: string | null
  createdAt: string
  updatedAt: string
}

// View types for the UI layer

export type CourseCatalogItem = {
  id: string
  code: string
  title: string
  summary: string
  category: string | null
  visibility: CourseVisibility
  isAssigned: boolean
  durationLabel: string
  statusLabel: string
  statusTone: StatusTone
  assignmentLabel: string
  progressLabel: string
  progressPercent: number
  moduleCount: number
  lessonCount: number
}

export type LessonView = {
  id: string
  moduleId: string
  title: string
  description: string | null
  summary: string | null
  lessonType: LessonType
  contentBody: string | null
  slideDeckUrl: string | null
  resourceUrl: string | null
  durationMinutes: number | null
  durationLabel: string
  isRequired: boolean
  streamVideoUrl: string | null
  streamEmbedUrl: string | null
  streamVideoId: string | null
  watchSeconds?: number | null
  lastViewedAt?: string | null
  progressStatus: LessonProgressState
  progressLabel: string
  progressTone: StatusTone
}

export type CourseModuleView = {
  id: string
  title: string
  description: string | null
  sortOrder: number
  progressPercent: number
  progressLabel: string
  lessons: LessonView[]
  assessments: (Assessment & { isPassed: boolean; bestScore: number | null; attemptCount: number })[]
  isLocked: boolean
}

export type CourseTrainingPhase = 'PRE_TEST' | 'TRAINING' | 'POST_TEST' | 'COMPLETED'

export type PrePostTestView = Assessment & {
  isPassed: boolean
  isCompleted: boolean
  bestScore: number | null
  attemptCount: number
}

export type CourseDetail = {
  id: string
  code: string
  title: string
  description: string
  objectives: string[]
  category: string | null
  status: CourseStatus
  isMandatory: boolean
  visibility: CourseVisibility
  defaultDeadlineDays: number | null
  certificateExpiryDays: number | null
  durationLabel: string
  assignment: {
    status: AssignmentStatus
    statusLabel: string
    statusTone: StatusTone
    dueLabel: string
    mandatoryLabel: string
    completedLabel: string | null
  } | null
  progress: {
    completedLessons: number
    totalLessons: number
    percent: number
    label: string
  }
  currentPhase: CourseTrainingPhase
  lastActiveLessonId?: string | null
  preTest: PrePostTestView | null
  postTest: PrePostTestView | null
  modules: CourseModuleView[]
  certificate: Certificate | null
}

export type CourseAssignedLearner = {
  id: string
  userId: string
  userName: string
  userEmail: string
  department: string | null
  mandatory: boolean
  status: AssignmentStatus
  statusLabel: string
  statusTone: StatusTone
  assignedAt: string
  dueAt: string | null
  completedAt: string | null
  assignedById: string
  assignedByName: string
  isSelfEnrolled: boolean
}
