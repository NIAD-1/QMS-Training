import type {
  Course,
  CourseModule,
  Lesson,
  CourseAssignment,
  LessonProgress,
  Assessment,
  AssessmentAttempt,
  Certificate,
  PrePostTestView,
  AssignmentStatus,
  LessonProgressState,
  StatusTone,
} from './types'

// ── Text & Date Formatting Helpers ──────────────────────────

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rem = minutes % 60
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`
}

export function formatDate(isoStr: string | Date | null): string {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function assignmentLabel(status: AssignmentStatus): string {
  switch (status) {
    case 'ASSIGNED':
      return 'Assigned'
    case 'IN_PROGRESS':
      return 'In Progress'
    case 'COMPLETED':
      return 'Completed'
    case 'OVERDUE':
      return 'Overdue'
    case 'EXPIRED':
      return 'Expired'
  }
}

export function assignmentTone(status: AssignmentStatus): StatusTone {
  switch (status) {
    case 'COMPLETED':
      return 'success'
    case 'IN_PROGRESS':
      return 'info'
    case 'OVERDUE':
    case 'EXPIRED':
      return 'warning'
    case 'ASSIGNED':
      return 'neutral'
  }
}

export function safeOptionString(opt: any): string {
  if (typeof opt === 'string') return opt.trim()
  if (typeof opt === 'number') return String(opt)
  if (opt && typeof opt === 'object') {
    return (opt.text || opt.label || opt.option || opt.value || opt.title || JSON.stringify(opt)).trim()
  }
  return String(opt ?? '').trim()
}

export function parseJsonArray(raw: any): string[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw.map(safeOptionString).filter(Boolean)
  }
  if (typeof raw === 'object') {
    return Object.values(raw).map(safeOptionString).filter(Boolean)
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.map(safeOptionString).filter(Boolean)
      }
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.values(parsed).map(safeOptionString).filter(Boolean)
      }
      return [raw.trim()]
    } catch {
      return raw.split('\n').map((s) => s.trim()).filter(Boolean)
    }
  }
  return []
}

export function safeIsoDate(val: any, fallback?: string): string | null {
  if (!val) return fallback ?? null
  if (typeof val === 'string') {
    const d = new Date(val)
    return isNaN(d.getTime()) ? fallback ?? null : d.toISOString()
  }
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? fallback ?? null : val.toISOString()
  }
  try {
    const d = new Date(val)
    return isNaN(d.getTime()) ? fallback ?? null : d.toISOString()
  } catch {
    return fallback ?? null
  }
}

// ── Entity Mappers (DB Raw Record -> Domain View Types) ───────

export function mapCourse(c: any): Course {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    objectives: parseJsonArray(c.objectives),
    category: c.category || null,
    status: c.status,
    isMandatory: c.isMandatory ?? false,
    visibility: c.visibility ?? 'PRIVATE',
    defaultDeadlineDays: c.defaultDeadlineDays || null,
    certificateExpiryDays: c.certificateExpiryDays || null,
    createdById: c.createdById,
    publishedAt: safeIsoDate(c.publishedAt),
    archivedAt: safeIsoDate(c.archivedAt),
    createdAt: safeIsoDate(c.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(c.updatedAt, new Date().toISOString())!,
  }
}

export function mapModule(m: any): CourseModule {
  return {
    id: m.id,
    courseId: m.courseId,
    title: m.title,
    description: m.description || null,
    sortOrder: m.sortOrder || 0,
    createdAt: safeIsoDate(m.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(m.updatedAt, new Date().toISOString())!,
  }
}

export function mapLesson(l: any): Lesson {
  return {
    id: l.id,
    moduleId: l.moduleId,
    title: l.title,
    lessonType: l.lessonType || 'VIDEO',
    description: l.description || null,
    summary: l.summary || null,
    thumbnailUrl: l.thumbnailUrl || null,
    contentBody: l.contentBody || null,
    slideDeckUrl: l.slideDeckUrl || null,
    resourceUrl: l.resourceUrl || null,
    streamVideoUrl: l.streamVideoUrl || null,
    streamEmbedUrl: l.streamEmbedUrl || null,
    streamVideoId: l.streamVideoId || null,
    durationMinutes: l.durationMinutes || null,
    sortOrder: l.sortOrder || 0,
    isRequired: l.isRequired ?? true,
    createdAt: safeIsoDate(l.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(l.updatedAt, new Date().toISOString())!,
  }
}

export function mapAssignment(a: any): CourseAssignment {
  return {
    id: a.id,
    courseId: a.courseId,
    userId: a.userId,
    assignedById: a.assignedById,
    mandatory: a.mandatory ?? true,
    dueAt: safeIsoDate(a.dueAt),
    assignedAt: safeIsoDate(a.assignedAt, new Date().toISOString())!,
    completedAt: safeIsoDate(a.completedAt),
    status: a.status as AssignmentStatus,
    createdAt: safeIsoDate(a.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(a.updatedAt, new Date().toISOString())!,
  }
}

export function mapProgress(p: any): LessonProgress {
  return {
    id: p.id,
    userId: p.userId,
    lessonId: p.lessonId,
    status: p.status as LessonProgressState,
    watchSeconds: p.watchSeconds || null,
    lastViewedAt: safeIsoDate(p.lastViewedAt),
    completedAt: safeIsoDate(p.completedAt),
    createdAt: safeIsoDate(p.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(p.updatedAt, new Date().toISOString())!,
  }
}

export function mapAssessment(a: any): Assessment {
  return {
    id: a.id,
    courseId: a.courseId,
    moduleId: a.moduleId || null,
    stage: a.stage || 'MODULE_QUIZ',
    title: a.title,
    instructions: a.instructions || null,
    passScore: a.passScore ?? 70,
    maxAttempts: a.maxAttempts || null,
    questions: (a.questions || []).map((q: any) => ({
      id: q.id,
      questionText: q.questionText || '',
      questionType: (q.questionType === 'TRUE_FALSE' || q.questionType === 'SHORT_ANSWER' ? q.questionType : 'MULTIPLE_CHOICE'),
      answerOptions: parseJsonArray(q.answerOptions),
      correctAnswer: q.correctAnswer || '',
      explanation: q.explanation || null,
      sortOrder: q.sortOrder || 0,
    })),
    createdAt: safeIsoDate(a.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(a.updatedAt, new Date().toISOString())!,
  }
}

export function mapAttempt(a: any): AssessmentAttempt {
  let answersList: any[] = []
  if (Array.isArray(a.answers)) {
    answersList = a.answers
  } else if (typeof a.answers === 'string') {
    try {
      const parsed = JSON.parse(a.answers)
      answersList = Array.isArray(parsed) ? parsed : []
    } catch {
      answersList = []
    }
  }

  return {
    id: a.id,
    assessmentId: a.assessmentId,
    courseId: a.courseId,
    userId: a.userId,
    attemptNumber: a.attemptNumber || 1,
    score: a.score || 0,
    passed: a.passed ?? false,
    answers: answersList,
    submittedAt: safeIsoDate(a.submittedAt, new Date().toISOString())!,
    createdAt: safeIsoDate(a.createdAt, new Date().toISOString())!,
  }
}

export function mapCertificate(c: any): Certificate {
  return {
    id: c.id,
    userId: c.userId,
    courseId: c.courseId,
    certificateNumber: c.certificateNumber,
    verificationToken: c.verificationToken,
    issuedAt: safeIsoDate(c.issuedAt, new Date().toISOString())!,
    expiresAt: safeIsoDate(c.expiresAt),
    revokedAt: safeIsoDate(c.revokedAt),
    revokedById: c.revokedById || null,
    createdAt: safeIsoDate(c.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(c.updatedAt, new Date().toISOString())!,
  }
}

export function buildTestView(
  raw: Assessment | undefined,
  attempts: AssessmentAttempt[],
): PrePostTestView | null {
  if (!raw) return null
  const userAttempts = attempts.filter((at) => at.assessmentId === raw.id)
  const isPreTest = raw.stage === 'PRE_TEST'
  // Pre-test is a baseline diagnostic evaluation; once submitted, it fulfills the pre-training requirement
  const isPassed = isPreTest ? userAttempts.length > 0 : userAttempts.some((at) => at.passed)
  const isCompleted = isPreTest
    ? userAttempts.length > 0
    : isPassed || (raw.maxAttempts !== null && userAttempts.length >= raw.maxAttempts)
  const bestScore = userAttempts.length > 0 ? Math.max(...userAttempts.map((at) => at.score)) : null

  return {
    ...raw,
    isPassed,
    isCompleted,
    bestScore,
    attemptCount: userAttempts.length,
  }
}
