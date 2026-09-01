import { prisma } from '@/lib/prisma'
import type {
  Course,
  CourseCatalogItem,
  CourseModule,
  Lesson,
  CourseAssignment,
  LessonProgress,
  Assessment,
  AssessmentAttempt,
  Certificate,
  CourseDetail,
  CourseModuleView,
  LessonView,
  PrePostTestView,
  AssignmentStatus,
  LessonProgressState,
  StatusTone,
} from './types'

// ── Helpers ──────────────────────────────────────────────────

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rem = minutes % 60
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`
}

function formatDate(isoStr: string | Date | null): string {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function assignmentLabel(status: AssignmentStatus): string {
  switch (status) {
    case 'ASSIGNED': return 'Assigned'
    case 'IN_PROGRESS': return 'In Progress'
    case 'COMPLETED': return 'Completed'
    case 'OVERDUE': return 'Overdue'
    case 'EXPIRED': return 'Expired'
  }
}

function assignmentTone(status: AssignmentStatus): StatusTone {
  switch (status) {
    case 'COMPLETED': return 'success'
    case 'IN_PROGRESS': return 'info'
    case 'OVERDUE':
    case 'EXPIRED': return 'warning'
    case 'ASSIGNED': return 'neutral'
  }
}

// ── Entity Mappers ───────────────────────────────────────────

function parseJsonArray(raw: any): string[] {
  if (Array.isArray(raw)) return raw.filter((item): item is string => typeof item === 'string')
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === 'string')
      return [raw]
    } catch {
      return raw.split('\n').map((s) => s.trim()).filter(Boolean)
    }
  }
  return []
}

function mapCourse(c: any): Course {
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
    publishedAt: c.publishedAt ? c.publishedAt.toISOString() : null,
    archivedAt: c.archivedAt ? c.archivedAt.toISOString() : null,
    createdAt: c.createdAt ? c.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: c.updatedAt ? c.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapModule(m: any): CourseModule {
  return {
    id: m.id,
    courseId: m.courseId,
    title: m.title,
    description: m.description || null,
    sortOrder: m.sortOrder || 0,
    createdAt: m.createdAt ? m.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: m.updatedAt ? m.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapLesson(l: any): Lesson {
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
    createdAt: l.createdAt ? l.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: l.updatedAt ? l.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapAssignment(a: any): CourseAssignment {
  return {
    id: a.id,
    courseId: a.courseId,
    userId: a.userId,
    assignedById: a.assignedById,
    mandatory: a.mandatory ?? true,
    dueAt: a.dueAt ? a.dueAt.toISOString() : null,
    assignedAt: a.assignedAt ? a.assignedAt.toISOString() : new Date().toISOString(),
    completedAt: a.completedAt ? a.completedAt.toISOString() : null,
    status: a.status as AssignmentStatus,
    createdAt: a.createdAt ? a.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: a.updatedAt ? a.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapProgress(p: any): LessonProgress {
  return {
    id: p.id,
    userId: p.userId,
    lessonId: p.lessonId,
    status: p.status as LessonProgressState,
    watchSeconds: p.watchSeconds || null,
    lastViewedAt: p.lastViewedAt ? p.lastViewedAt.toISOString() : null,
    completedAt: p.completedAt ? p.completedAt.toISOString() : null,
    createdAt: p.createdAt ? p.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: p.updatedAt ? p.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapAssessment(a: any): Assessment {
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
      questionType: q.questionType || 'SINGLE_CHOICE',
      answerOptions: parseJsonArray(q.answerOptions),
      correctAnswer: q.correctAnswer || '',
      explanation: q.explanation || null,
      sortOrder: q.sortOrder || 0,
    })),
    createdAt: a.createdAt ? a.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: a.updatedAt ? a.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapAttempt(a: any): AssessmentAttempt {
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
    submittedAt: a.submittedAt ? a.submittedAt.toISOString() : new Date().toISOString(),
    createdAt: a.createdAt ? a.createdAt.toISOString() : new Date().toISOString(),
  }
}

function mapCertificate(c: any): Certificate {
  return {
    id: c.id,
    userId: c.userId,
    courseId: c.courseId,
    certificateNumber: c.certificateNumber,
    verificationToken: c.verificationToken,
    issuedAt: c.issuedAt ? c.issuedAt.toISOString() : new Date().toISOString(),
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    revokedAt: c.revokedAt ? c.revokedAt.toISOString() : null,
    revokedById: c.revokedById || null,
    createdAt: c.createdAt ? c.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: c.updatedAt ? c.updatedAt.toISOString() : new Date().toISOString(),
  }
}

// ── Course Queries ───────────────────────────────────────────

export async function getAllCourses(): Promise<Course[]> {
  const courses = await prisma.course.findMany({
    orderBy: { createdAt: 'desc' },
  })
  return courses.map(mapCourse)
}

export async function getPublishedCourses(): Promise<Course[]> {
  const courses = await prisma.course.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: { createdAt: 'desc' },
  })
  return courses.map(mapCourse)
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function getCourseById(idOrCode: string): Promise<Course | null> {
  if (!idOrCode) return null
  if (UUID_REGEX.test(idOrCode)) {
    try {
      const course = await prisma.course.findUnique({ where: { id: idOrCode } })
      if (course) return mapCourse(course)
    } catch {
      // Fall through to getCourseByCode
    }
  }
  return getCourseByCode(idOrCode)
}

export async function getCourseByCode(code: string): Promise<Course | null> {
  if (!code) return null
  try {
    const course = await prisma.course.findUnique({ where: { code } })
    if (!course) return null
    return mapCourse(course)
  } catch {
    return null
  }
}

export async function getCourseModules(courseId: string): Promise<CourseModule[]> {
  if (!courseId || !UUID_REGEX.test(courseId)) return []
  try {
    const modules = await prisma.courseModule.findMany({
      where: { courseId },
      orderBy: { sortOrder: 'asc' },
    })
    return modules.map(mapModule)
  } catch {
    return []
  }
}

export async function getLessonsForModule(moduleId: string): Promise<Lesson[]> {
  if (!moduleId || !UUID_REGEX.test(moduleId)) return []
  try {
    const lessons = await prisma.lesson.findMany({
      where: { moduleId },
      orderBy: { sortOrder: 'asc' },
    })
    return lessons.map(mapLesson)
  } catch {
    return []
  }
}

export async function getLessonById(lessonId: string): Promise<Lesson | null> {
  if (!lessonId || !UUID_REGEX.test(lessonId)) return null
  try {
    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } })
    if (!lesson) return null
    return mapLesson(lesson)
  } catch {
    return null
  }
}

export async function getAssignmentsForUser(userId: string): Promise<CourseAssignment[]> {
  if (!userId || !UUID_REGEX.test(userId)) return []
  try {
    const assignments = await prisma.courseAssignment.findMany({
      where: { userId },
    })
    return assignments.map(mapAssignment)
  } catch {
    return []
  }
}

export async function getAllAssignments(): Promise<CourseAssignment[]> {
  const assignments = await prisma.courseAssignment.findMany()
  return assignments.map(mapAssignment)
}

export async function getUserProgressForCourse(userId: string, courseId: string): Promise<LessonProgress[]> {
  if (!userId || !courseId || !UUID_REGEX.test(userId) || !UUID_REGEX.test(courseId)) return []
  try {
    const progress = await prisma.lessonProgress.findMany({
      where: {
        userId,
        lesson: {
          module: { courseId },
        },
      },
    })
    return progress.map(mapProgress)
  } catch {
    return []
  }
}

export async function getAssessmentsForCourse(courseId: string): Promise<Assessment[]> {
  if (!courseId || !UUID_REGEX.test(courseId)) return []
  try {
    const assessments = await prisma.assessment.findMany({
      where: { courseId },
      include: { questions: true },
    })
    return assessments.map(mapAssessment)
  } catch {
    return []
  }
}

export async function getAttemptsForUser(userId: string, courseId: string): Promise<AssessmentAttempt[]> {
  if (!userId || !courseId || !UUID_REGEX.test(userId) || !UUID_REGEX.test(courseId)) return []
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { userId, courseId },
      include: { answers: true },
      orderBy: { attemptNumber: 'desc' },
    })
    return attempts.map(mapAttempt)
  } catch {
    return []
  }
}

export async function getCertificatesForUser(userId: string): Promise<Certificate[]> {
  if (!userId || !UUID_REGEX.test(userId)) return []
  try {
    const certs = await prisma.certificate.findMany({
      where: { userId },
    })
    return certs.map(mapCertificate)
  } catch {
    return []
  }
}

export async function getCertificateForUserCourse(userId: string, courseId: string): Promise<Certificate | null> {
  if (!userId || !courseId || !UUID_REGEX.test(userId) || !UUID_REGEX.test(courseId)) return null
  try {
    const cert = await prisma.certificate.findFirst({
      where: { userId, courseId },
    })
    if (!cert) return null
    return mapCertificate(cert)
  } catch {
    return null
  }
}

// ── Catalogue & Learning Views ───────────────────────────────

export async function getCourseCatalog(userId: string): Promise<CourseCatalogItem[]> {
  if (userId) {
    try {
      const publishedMandatory = await prisma.course.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ isMandatory: true }, { code: 'RAC-101' }],
        },
        select: { id: true, createdById: true, defaultDeadlineDays: true },
      })
      if (publishedMandatory.length > 0) {
        const existingAssignments = await prisma.courseAssignment.findMany({
          where: {
            userId,
            courseId: { in: publishedMandatory.map((c) => c.id) },
          },
          select: { courseId: true },
        })
        const existingIds = new Set(existingAssignments.map((a) => a.courseId))
        const missing = publishedMandatory.filter((c) => !existingIds.has(c.id))
        if (missing.length > 0) {
          await Promise.all(
            missing.map((c) => {
              const dueAt = c.defaultDeadlineDays
                ? new Date(Date.now() + c.defaultDeadlineDays * 24 * 60 * 60 * 1000)
                : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
              return prisma.courseAssignment.create({
                data: {
                  userId,
                  courseId: c.id,
                  assignedById: c.createdById || userId,
                  mandatory: true,
                  status: 'ASSIGNED',
                  dueAt,
                },
              }).catch(() => null)
            })
          )
        }
      }
    } catch { /* non-blocking */ }
  }

  const published = await prisma.course.findMany({
    where: { status: 'PUBLISHED' },
    include: {
      modules: {
        include: {
          lessons: true,
        },
      },
      assignments: {
        where: { userId },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const userProgress = await prisma.lessonProgress.findMany({
    where: { userId },
  })
  const completedLessonIds = new Set(userProgress.filter((p) => p.status === 'COMPLETED').map((p) => p.lessonId))

  const items: CourseCatalogItem[] = []

  for (const course of published) {
    let lessonCount = 0
    let durationTotal = 0
    let completedCount = 0

    for (const mod of course.modules) {
      lessonCount += mod.lessons.length
      durationTotal += mod.lessons.reduce((acc, l) => acc + (l.durationMinutes || 0), 0)
      completedCount += mod.lessons.filter((l) => completedLessonIds.has(l.id)).length
    }

    const assignment = course.assignments[0]
    const progressPercent = lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0

    let statusLabel = 'Available'
    let statusTone: StatusTone = 'neutral'

    if (assignment) {
      statusLabel = assignmentLabel(assignment.status as AssignmentStatus)
      statusTone = assignmentTone(assignment.status as AssignmentStatus)
    } else if (progressPercent === 100) {
      statusLabel = 'Completed'
      statusTone = 'success'
    } else if (progressPercent > 0) {
      statusLabel = 'In Progress'
      statusTone = 'info'
    }

    items.push({
      id: course.id,
      code: course.code,
      title: course.title,
      summary: course.description,
      category: course.category,
      durationLabel: formatDuration(durationTotal),
      statusLabel,
      statusTone,
      assignmentLabel: assignment ? (assignment.mandatory ? 'Mandatory' : 'Optional') : 'Self-Enrolled',
      progressLabel: `${completedCount}/${lessonCount} lessons`,
      progressPercent,
      moduleCount: course.modules.length,
      lessonCount,
    })
  }

  return items
}

export async function getPublicCatalogue() {
  const published = await prisma.course.findMany({
    where: { status: 'PUBLISHED' },
    include: {
      modules: {
        include: {
          lessons: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const map = new Map<string, any[]>()

  for (const course of published) {
    let lessonCount = 0
    let durationTotal = 0

    for (const mod of course.modules) {
      lessonCount += mod.lessons.length
      durationTotal += mod.lessons.reduce((acc, l) => acc + (l.durationMinutes || 0), 0)
    }

    const catName = course.category || 'General Quality Management'
    if (!map.has(catName)) map.set(catName, [])
    map.get(catName)!.push({
      id: course.id,
      code: course.code,
      title: course.title,
      summary: course.description,
      category: course.category,
      durationLabel: formatDuration(durationTotal),
      moduleCount: course.modules.length,
      lessonCount,
    })
  }

  return Array.from(map.entries()).map(([name, courses]) => ({
    name,
    courses,
  }))
}

export async function getMandatoryTrainingForUser(userId: string) {
  if (!userId) return []

  try {
    // 1. Auto-assign any published mandatory courses (including RAC-101) if not already assigned
    const publishedCourses = await prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          { isMandatory: true },
          { code: 'RAC-101' },
        ],
      },
      select: { id: true, createdById: true, defaultDeadlineDays: true },
    })

    if (publishedCourses.length > 0) {
      const existingAssignments = await prisma.courseAssignment.findMany({
        where: {
          userId,
          courseId: { in: publishedCourses.map((c) => c.id) },
        },
        select: { courseId: true },
      })
      const existingIds = new Set(existingAssignments.map((a) => a.courseId))
      const missing = publishedCourses.filter((c) => !existingIds.has(c.id))

      if (missing.length > 0) {
        await Promise.all(
          missing.map((c) => {
            const dueAt = c.defaultDeadlineDays
              ? new Date(Date.now() + c.defaultDeadlineDays * 24 * 60 * 60 * 1000)
              : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            return prisma.courseAssignment.create({
              data: {
                userId,
                courseId: c.id,
                assignedById: c.createdById || userId,
                mandatory: true,
                status: 'ASSIGNED',
                dueAt,
              },
            }).catch(() => null)
          })
        )
      }
    }
  } catch (err) {
    console.warn('[getMandatoryTrainingForUser] Auto-assignment notice:', err)
  }

  const assignments = await prisma.courseAssignment.findMany({
    where: { userId, mandatory: true },
    include: {
      course: {
        include: {
          modules: {
            include: {
              lessons: true,
            },
          },
        },
      },
    },
  })

  const userProgress = await prisma.lessonProgress.findMany({
    where: { userId },
  })
  const completedLessonIds = new Set(userProgress.filter((p) => p.status === 'COMPLETED').map((p) => p.lessonId))

  const results = []
  for (const a of assignments) {
    const course = a.course
    if (course) {
      let lessonCount = 0
      let durationTotal = 0
      let completedCount = 0

      for (const mod of course.modules) {
        lessonCount += mod.lessons.length
        durationTotal += mod.lessons.reduce((acc, l) => acc + (l.durationMinutes || 0), 0)
        completedCount += mod.lessons.filter((l) => completedLessonIds.has(l.id)).length
      }

      const progressPercent = lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0
      const isExpired = a.dueAt ? new Date() > new Date(a.dueAt) : false
      const daysRemaining = a.dueAt ? Math.max(0, Math.ceil((new Date(a.dueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : null

      results.push({
        id: a.id,
        courseId: course.id,
        code: course.code,
        title: course.title,
        summary: course.description,
        category: course.category,
        mandatory: a.mandatory,
        status: a.status as AssignmentStatus,
        statusLabel: assignmentLabel(a.status as AssignmentStatus),
        statusTone: assignmentTone(a.status as AssignmentStatus),
        dueAt: a.dueAt ? a.dueAt.toISOString() : null,
        dueLabel: a.dueAt ? formatDate(a.dueAt) : 'No Deadline',
        assignedLabel: `Assigned ${formatDate(a.assignedAt)}`,
        completedLabel: a.completedAt ? `Completed ${formatDate(a.completedAt)}` : null,
        progressLabel: `${completedCount}/${lessonCount} lessons`,
        durationLabel: formatDuration(durationTotal),
        progressPercent,
        moduleCount: course.modules.length,
        lessonCount,
        isExpired,
        daysRemaining,
      })
    }
  }

  return results
}

export const getModulesForCourse = getCourseModules

export async function getLearningRecord(userId: string) {
  const assignments = await prisma.courseAssignment.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          modules: {
            include: {
              lessons: true,
            },
          },
        },
      },
    },
  })
  const certs = await getCertificatesForUser(userId)
  const userProgress = await prisma.lessonProgress.findMany({
    where: { userId },
  })
  const completedLessonIds = new Set(userProgress.filter((p) => p.status === 'COMPLETED').map((p) => p.lessonId))

  const records = []
  for (const a of assignments) {
    const course = a.course
    if (course) {
      const cert = certs.find((c) => c.courseId === course.id) || null
      let lessonCount = 0
      let durationTotal = 0
      let completedCount = 0

      for (const mod of course.modules) {
        lessonCount += mod.lessons.length
        durationTotal += mod.lessons.reduce((acc, l) => acc + (l.durationMinutes || 0), 0)
        completedCount += mod.lessons.filter((l) => completedLessonIds.has(l.id)).length
      }

      const progressPercent = lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0
      const isExpired = a.dueAt ? new Date() > new Date(a.dueAt) : false
      const daysRemaining = a.dueAt ? Math.max(0, Math.ceil((new Date(a.dueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : null

      records.push({
        id: a.id,
        courseId: course.id,
        code: course.code,
        title: course.title,
        category: course.category,
        status: a.status as AssignmentStatus,
        statusLabel: assignmentLabel(a.status as AssignmentStatus),
        statusTone: assignmentTone(a.status as AssignmentStatus),
        assignedAt: a.assignedAt ? a.assignedAt.toISOString() : '',
        completedAt: a.completedAt ? a.completedAt.toISOString() : null,
        certificate: cert,
        completedLessons: completedCount,
        totalLessons: lessonCount,
        durationLabel: formatDuration(durationTotal),
        progressPercent,
        lastActivityLabel: a.completedAt ? formatDate(a.completedAt) : formatDate(a.assignedAt),
        isExpired,
        daysRemaining,
        dueLabel: a.dueAt ? formatDate(a.dueAt) : 'No Deadline',
        currentModuleTitle: course.modules[0]?.title || null,
        currentLessonTitle: null,
      })
    }
  }

  return records
}

export async function getCourseDetail(courseIdOrCode: string, userId: string): Promise<CourseDetail | null> {
  const course = await getCourseById(courseIdOrCode)
  if (!course) return null

  const modules = await getCourseModules(course.id)
  const assignments = await getAssignmentsForUser(userId)
  const assignment = assignments.find((a) => a.courseId === course.id) || null
  const userProgress = await getUserProgressForCourse(userId, course.id)
  const attempts = await getAttemptsForUser(userId, course.id)
  const assessments = await getAssessmentsForCourse(course.id)
  const certificate = await getCertificateForUserCourse(userId, course.id)

  const preTestRaw = assessments.find((a) => a.stage === 'PRE_TEST')
  const postTestRaw = assessments.find((a) => a.stage === 'POST_TEST')

  function buildTestView(raw: Assessment | undefined): PrePostTestView | null {
    if (!raw) return null
    const userAttempts = attempts.filter((at) => at.assessmentId === raw.id)
    const isPassed = userAttempts.some((at) => at.passed)
    const bestScore = userAttempts.length > 0 ? Math.max(...userAttempts.map((at) => at.score)) : null

    return {
      ...raw,
      isPassed,
      isCompleted: isPassed || (raw.maxAttempts !== null && userAttempts.length >= raw.maxAttempts),
      bestScore,
      attemptCount: userAttempts.length,
    }
  }

  const preTest = buildTestView(preTestRaw)
  const postTest = buildTestView(postTestRaw)

  let totalLessons = 0
  let completedLessons = 0
  let totalDuration = 0

  const moduleViews: CourseModuleView[] = []
  let isNextModuleLocked = false

  for (const mod of modules) {
    const lessons = await getLessonsForModule(mod.id)
    const isLocked = isNextModuleLocked

    let modCompleted = 0
    const lessonViews: LessonView[] = []

    for (const les of lessons) {
      totalLessons++
      totalDuration += les.durationMinutes || 0

      const p = userProgress.find((prog) => prog.lessonId === les.id)
      const pStatus: LessonProgressState = p ? p.status : 'NOT_STARTED'
      if (pStatus === 'COMPLETED') {
        completedLessons++
        modCompleted++
      }

      let pTone: StatusTone = 'neutral'
      if (pStatus === 'COMPLETED') pTone = 'success'
      else if (pStatus === 'IN_PROGRESS') pTone = 'info'

      lessonViews.push({
        id: les.id,
        moduleId: mod.id,
        title: les.title,
        description: les.description,
        summary: les.summary,
        lessonType: les.lessonType,
        contentBody: les.contentBody,
        slideDeckUrl: les.slideDeckUrl,
        resourceUrl: les.resourceUrl,
        durationMinutes: les.durationMinutes,
        durationLabel: les.durationMinutes ? `${les.durationMinutes} min` : '',
        isRequired: les.isRequired,
        streamVideoUrl: les.streamVideoUrl,
        streamEmbedUrl: les.streamEmbedUrl,
        streamVideoId: les.streamVideoId,
        progressStatus: pStatus,
        progressLabel: pStatus === 'COMPLETED' ? 'Completed' : pStatus === 'IN_PROGRESS' ? 'In Progress' : 'Not Started',
        progressTone: pTone,
      })
    }

    const modTotal = lessons.length
    const modPercent = modTotal > 0 ? Math.round((modCompleted / modTotal) * 100) : 0

    const modAssessments = assessments.filter((a) => a.moduleId === mod.id)
    let passedAllAssessments = true

    const mappedAssessments = modAssessments.map((a) => {
      const userAttempts = attempts.filter((at) => at.assessmentId === a.id)
      const passed = userAttempts.some((at) => at.passed)
      const bestScore = userAttempts.length > 0 ? Math.max(...userAttempts.map((at) => at.score)) : null
      if (!passed) passedAllAssessments = false

      return {
        ...a,
        isPassed: passed,
        bestScore,
        attemptCount: userAttempts.length,
      }
    })

    if (!passedAllAssessments || modCompleted < modTotal) {
      isNextModuleLocked = true
    }

    moduleViews.push({
      id: mod.id,
      title: mod.title,
      description: mod.description,
      sortOrder: mod.sortOrder,
      isLocked,
      progressPercent: modPercent,
      progressLabel: `${modCompleted}/${modTotal} completed`,
      lessons: lessonViews,
      assessments: mappedAssessments,
    })
  }

  const overallProgressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  let currentPhase: CourseDetail['currentPhase'] = 'TRAINING'
  if (preTest && !preTest.isCompleted) {
    currentPhase = 'PRE_TEST'
  } else if (overallProgressPercent === 100) {
    if (postTest && !postTest.isPassed) {
      currentPhase = 'POST_TEST'
    } else {
      currentPhase = 'COMPLETED'
    }
  }

  return {
    id: course.id,
    code: course.code,
    title: course.title,
    description: course.description,
    objectives: course.objectives,
    category: course.category,
    status: course.status,
    isMandatory: course.isMandatory,
    visibility: course.visibility,
    defaultDeadlineDays: course.defaultDeadlineDays,
    certificateExpiryDays: course.certificateExpiryDays,
    durationLabel: formatDuration(totalDuration),
    assignment: assignment ? {
      status: assignment.status,
      statusLabel: assignmentLabel(assignment.status),
      statusTone: assignmentTone(assignment.status),
      dueLabel: assignment.dueAt ? `Due ${formatDate(assignment.dueAt)}` : 'No Deadline',
      mandatoryLabel: assignment.mandatory ? 'Mandatory' : 'Optional',
      completedLabel: assignment.completedAt ? `Completed ${formatDate(assignment.completedAt)}` : null,
    } : null,
    progress: {
      completedLessons,
      totalLessons,
      percent: overallProgressPercent,
      label: `${completedLessons}/${totalLessons} lessons completed`,
    },
    currentPhase,
    preTest,
    postTest,
    modules: moduleViews,
    certificate,
  }
}
