import { adminDb } from '@/lib/firebase-admin'
import { createNotification } from '@/modules/notifications/repository'
import type { SessionUser } from '@/modules/users/types'
import type {
  Course,
  CourseModule,
  Lesson,
  CourseAssignment,
  LessonProgress,
  Assessment,
  AssessmentAttempt,
  Certificate,
  CourseCatalogItem,
  CourseDetail,
  CourseModuleView,
  CourseTrainingPhase,
  LessonView,
  PrePostTestView,
  StatusTone,
  AssignmentStatus,
  LessonProgressState,
} from './types'

// ── Helpers ──────────────────────────────────────────────────

function assignmentTone(status: AssignmentStatus): StatusTone {
  switch (status) {
    case 'COMPLETED': return 'success'
    case 'IN_PROGRESS': return 'info'
    case 'OVERDUE': case 'EXPIRED': return 'warning'
    default: return 'neutral'
  }
}

function assignmentLabel(status: AssignmentStatus): string {
  switch (status) {
    case 'ASSIGNED': return 'Assigned'
    case 'IN_PROGRESS': return 'In Progress'
    case 'COMPLETED': return 'Completed'
    case 'OVERDUE': return 'Overdue'
    case 'EXPIRED': return 'Expired'
    default: return status
  }
}

function progressTone(status: LessonProgressState): StatusTone {
  switch (status) {
    case 'COMPLETED': return 'success'
    case 'IN_PROGRESS': return 'info'
    default: return 'neutral'
  }
}

function progressLabel(status: LessonProgressState): string {
  switch (status) {
    case 'COMPLETED': return 'Completed'
    case 'IN_PROGRESS': return 'In Progress'
    default: return 'Not Started'
  }
}

function formatDuration(minutes: number | null): string {
  if (!minutes) return '—'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  return remaining > 0 ? `${hours}h ${remaining}m` : `${hours}h`
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function dueTimestamp(dateStr: string | null) {
  if (!dateStr) return null
  const date = dateStr.length === 10 ? new Date(`${dateStr}T23:59:59.999`) : new Date(dateStr)
  const timestamp = date.getTime()
  return Number.isNaN(timestamp) ? null : timestamp
}

function shouldExpireAssignment(assignment: CourseAssignment) {
  if (!assignment.dueAt) return false
  if (assignment.status === 'COMPLETED' || assignment.status === 'OVERDUE' || assignment.status === 'EXPIRED') {
    return false
  }

  const dueTime = dueTimestamp(assignment.dueAt)
  return dueTime !== null && Date.now() > dueTime
}

function isLearnerVisibleAssignment(assignment: CourseAssignment | undefined) {
  if (!assignment) return false
  return assignment.status !== 'OVERDUE' && assignment.status !== 'EXPIRED'
}

async function applyOverdueState(assignments: CourseAssignment[]) {
  const now = new Date().toISOString()
  const updates = assignments.filter(shouldExpireAssignment)

  await Promise.all(
    updates.map(async (assignment) => {
      await adminDb.collection('assignments').doc(assignment.id).update({
        status: 'OVERDUE' satisfies AssignmentStatus,
        updatedAt: now,
      })

      await createNotification({
        userId: assignment.userId,
        title: 'Training window closed',
        body: 'A course assignment passed its completion window and has been recorded as overdue.',
        href: '/notifications',
        tone: 'WARNING',
        metadata: {
          type: 'assignment_overdue',
          assignmentId: assignment.id,
          courseId: assignment.courseId,
        },
        idempotencyKey: `overdue_assignment_${assignment.id}`,
      })
    }),
  )

  return assignments.map((assignment) =>
    updates.some((item) => item.id === assignment.id)
      ? { ...assignment, status: 'OVERDUE' as AssignmentStatus, updatedAt: now }
      : assignment,
  )
}

// ── Course Queries ───────────────────────────────────────────

export async function getAllCourses(): Promise<Course[]> {
  const snapshot = await adminDb
    .collection('courses')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as Course)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getPublishedCourses(): Promise<Course[]> {
  const snapshot = await adminDb
    .collection('courses')
    .where('status', '==', 'PUBLISHED')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as Course)
    .sort((a, b) => a.title.localeCompare(b.title))
}

export async function getCourseById(courseId: string): Promise<Course | null> {
  const doc = await adminDb.collection('courses').doc(courseId).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as Course
}

function routeParamCandidates(value: string) {
  const trimmed = value.trim()
  let decoded = trimmed

  try {
    decoded = decodeURIComponent(trimmed)
  } catch {
    decoded = trimmed
  }

  return Array.from(new Set([trimmed, decoded, decoded.toUpperCase()])).filter(Boolean)
}

export async function getCourseByCode(code: string): Promise<Course | null> {
  const candidates = routeParamCandidates(code)

  for (const candidate of candidates) {
    if (!candidate.includes('/')) {
      const byId = await adminDb.collection('courses').doc(candidate).get()
      if (byId.exists) {
        return { id: byId.id, ...byId.data() } as Course
      }
    }

    const snapshot = await adminDb
      .collection('courses')
      .where('code', '==', candidate)
      .limit(1)
      .get()

    if (!snapshot.empty) {
      const doc = snapshot.docs[0]
      return { id: doc.id, ...doc.data() } as Course
    }
  }

  return null
}

// ── Module Queries ───────────────────────────────────────────

export async function getModulesForCourse(courseId: string): Promise<CourseModule[]> {
  const snapshot = await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as CourseModule)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
}

// ── Lesson Queries ───────────────────────────────────────────

export async function getLessonsForModule(courseId: string, moduleId: string): Promise<Lesson[]> {
  const snapshot = await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .doc(moduleId)
    .collection('lessons')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as Lesson)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
}

export async function getLessonById(courseId: string, moduleId: string, lessonId: string): Promise<Lesson | null> {
  const doc = await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .doc(moduleId)
    .collection('lessons')
    .doc(lessonId)
    .get()

  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as Lesson
}

export async function getAllLessonsForCourse(courseId: string): Promise<{ moduleId: string; lesson: Lesson }[]> {
  const modules = await getModulesForCourse(courseId)
  const allLessons: { moduleId: string; lesson: Lesson }[] = []

  for (const mod of modules) {
    const lessons = await getLessonsForModule(courseId, mod.id)
    lessons.forEach((lesson) => allLessons.push({ moduleId: mod.id, lesson }))
  }

  return allLessons
}

// ── Assignment Queries ───────────────────────────────────────

export async function getAssignmentsForUser(userId: string): Promise<CourseAssignment[]> {
  const snapshot = await adminDb
    .collection('assignments')
    .where('userId', '==', userId)
    .get()

  const assignments = snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as CourseAssignment)
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt))
  return applyOverdueState(assignments)
}

export async function getAssignmentForUserCourse(userId: string, courseId: string): Promise<CourseAssignment | null> {
  const snapshot = await adminDb
    .collection('assignments')
    .where('userId', '==', userId)
    .where('courseId', '==', courseId)
    .limit(1)
    .get()

  if (snapshot.empty) return null
  const doc = snapshot.docs[0]
  const [assignment] = await applyOverdueState([{ id: doc.id, ...doc.data() } as CourseAssignment])
  return assignment
}

export async function getAllAssignments(): Promise<CourseAssignment[]> {
  const snapshot = await adminDb
    .collection('assignments')
    .get()

  const assignments = snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as CourseAssignment)
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt))
  return applyOverdueState(assignments)
}

// ── Progress Queries ─────────────────────────────────────────

export async function getLessonProgressForUser(userId: string, courseId: string): Promise<LessonProgress[]> {
  const snapshot = await adminDb
    .collection('lesson_progress')
    .where('userId', '==', userId)
    .where('courseId', '==', courseId)
    .get()

  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as LessonProgress)
}

export async function getRecentlyWatched(userId: string, limit = 5): Promise<LessonProgress[]> {
  const snapshot = await adminDb
    .collection('lesson_progress')
    .where('userId', '==', userId)
    .where('status', 'in', ['IN_PROGRESS', 'COMPLETED'])
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as LessonProgress)
    .sort((a, b) => (b.lastViewedAt ?? '').localeCompare(a.lastViewedAt ?? ''))
    .slice(0, limit)
}

// ── Assessment Queries ───────────────────────────────────────

export async function getAssessmentsForCourse(courseId: string): Promise<Assessment[]> {
  const snapshot = await adminDb
    .collection('assessments')
    .where('courseId', '==', courseId)
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as Assessment)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function getAttemptsForUser(userId: string, assessmentId: string): Promise<AssessmentAttempt[]> {
  const snapshot = await adminDb
    .collection('assessment_attempts')
    .where('userId', '==', userId)
    .where('assessmentId', '==', assessmentId)
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as AssessmentAttempt)
    .sort((a, b) => b.attemptNumber - a.attemptNumber)
}

// ── Certificate Queries ──────────────────────────────────────

export async function getCertificatesForUser(userId: string): Promise<Certificate[]> {
  const snapshot = await adminDb
    .collection('certificates')
    .where('userId', '==', userId)
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as Certificate)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
}

export async function getCertificateByNumber(certNumber: string): Promise<Certificate | null> {
  const snapshot = await adminDb
    .collection('certificates')
    .where('certificateNumber', '==', certNumber)
    .limit(1)
    .get()

  if (snapshot.empty) return null
  const doc = snapshot.docs[0]
  return { id: doc.id, ...doc.data() } as Certificate
}

// ── Catalog Aggregation ──────────────────────────────────────

export async function getCourseCatalog(user: SessionUser): Promise<CourseCatalogItem[]> {
  const isAdmin = user.role === 'ADMIN' || user.role === 'SUPERVISOR'
  const assignments = await getAssignmentsForUser(user.id)
  const assignmentMap = new Map(assignments.map((a) => [a.courseId, a]))
  const allCourses = isAdmin ? await getAllCourses() : await getPublishedCourses()
  const courses = isAdmin
    ? allCourses
    : allCourses.filter((course) => isLearnerVisibleAssignment(assignmentMap.get(course.id)))

  const catalog: CourseCatalogItem[] = []

  for (const course of courses) {
    const modules = await getModulesForCourse(course.id)
    let totalLessons = 0
    let totalDuration = 0

    for (const mod of modules) {
      const lessons = await getLessonsForModule(course.id, mod.id)
      totalLessons += lessons.length
      lessons.forEach((l) => { totalDuration += l.durationMinutes ?? 0 })
    }

    const assignment = assignmentMap.get(course.id)
    const progressData = assignment ? await getLessonProgressForUser(user.id, course.id) : []
    const completedLessons = progressData.filter((p) => p.status === 'COMPLETED').length
    const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    let statusLabel = course.status === 'PUBLISHED' ? 'Available' : course.status
    let statusTone: StatusTone = 'neutral'

    if (assignment) {
      statusLabel = assignmentLabel(assignment.status)
      statusTone = assignmentTone(assignment.status)
    } else if (course.status === 'PUBLISHED') {
      statusTone = 'info'
    }

    catalog.push({
      id: course.id,
      code: course.code,
      title: course.title,
      summary: course.description,
      category: course.category,
      durationLabel: formatDuration(totalDuration),
      statusLabel,
      statusTone,
      assignmentLabel: assignment
        ? assignment.dueAt
          ? `Due ${formatDate(assignment.dueAt)}`
          : `Assigned ${formatDate(assignment.assignedAt)}`
        : 'Not assigned',
      progressLabel: `${progressPercent}% complete`,
      progressPercent,
      moduleCount: modules.length,
      lessonCount: totalLessons,
    })
  }

  return catalog
}

// ── Mandatory Training (assigned to user) ────────────────────

export type MandatoryTrainingItem = {
  id: string
  courseId: string
  code: string
  title: string
  category: string | null
  mandatory: boolean
  status: AssignmentStatus
  statusLabel: string
  statusTone: StatusTone
  dueAt: string | null
  dueLabel: string
  assignedAt: string
  assignedLabel: string
  completedAt: string | null
  completedLabel: string | null
  isExpired: boolean
  expirationTimestamp: number | null
  daysRemaining: number | null
  progressPercent: number
  progressLabel: string
  moduleCount: number
  lessonCount: number
  durationLabel: string
}

export async function getMandatoryTrainingForUser(userId: string): Promise<MandatoryTrainingItem[]> {
  const assignments = await getAssignmentsForUser(userId)
  const items: MandatoryTrainingItem[] = []

  for (const assignment of assignments) {
    const course = await getCourseById(assignment.courseId)
    if (!course || course.status !== 'PUBLISHED') continue

    const modules = await getModulesForCourse(course.id)
    let totalLessons = 0
    let totalDuration = 0
    for (const mod of modules) {
      const lessons = await getLessonsForModule(course.id, mod.id)
      totalLessons += lessons.length
      lessons.forEach((l) => { totalDuration += l.durationMinutes ?? 0 })
    }

    const progressData = await getLessonProgressForUser(userId, course.id)
    const completedLessons = progressData.filter((p) => p.status === 'COMPLETED').length
    const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    let daysRemaining: number | null = null
    let isExpired = false
    let expirationTimestamp: number | null = null
    if (assignment.dueAt) {
      const dueTime = dueTimestamp(assignment.dueAt)
      if (dueTime) {
        expirationTimestamp = dueTime
        const diff = dueTime - Date.now()
        daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24))
        isExpired = diff < 0
      }
    }

    items.push({
      id: assignment.id,
      courseId: course.id,
      code: course.code,
      title: course.title,
      category: course.category,
      mandatory: assignment.mandatory,
      status: assignment.status,
      statusLabel: assignmentLabel(assignment.status),
      statusTone: assignmentTone(assignment.status),
      dueAt: assignment.dueAt,
      dueLabel: assignment.dueAt ? `Due ${formatDate(assignment.dueAt)}` : 'No deadline',
      assignedAt: assignment.assignedAt,
      assignedLabel: `Assigned ${formatDate(assignment.assignedAt)}`,
      completedAt: assignment.completedAt,
      completedLabel: assignment.completedAt ? `Completed ${formatDate(assignment.completedAt)}` : null,
      isExpired,
      expirationTimestamp,
      daysRemaining,
      progressPercent,
      progressLabel: `${progressPercent}% complete (${completedLessons}/${totalLessons})`,
      moduleCount: modules.length,
      lessonCount: totalLessons,
      durationLabel: formatDuration(totalDuration),
    })
  }

  // Sort: overdue first, then by due date ascending, then assigned date
  return items.sort((a, b) => {
    const priority: Record<string, number> = { OVERDUE: 0, IN_PROGRESS: 1, ASSIGNED: 2, COMPLETED: 3, EXPIRED: 4 }
    const pa = priority[a.status] ?? 5
    const pb = priority[b.status] ?? 5
    if (pa !== pb) return pa - pb
    if (a.dueAt && b.dueAt) return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
    return 0
  })
}

// ── Public Catalogue (all published courses) ─────────────────

export type CatalogueCategory = {
  name: string
  courses: {
    id: string
    code: string
    title: string
    summary: string
    category: string | null
    moduleCount: number
    lessonCount: number
    durationLabel: string
  }[]
}

export async function getPublicCatalogue(): Promise<CatalogueCategory[]> {
  const courses = await getPublishedCourses()
  const categoryMap = new Map<string, CatalogueCategory['courses']>()

  for (const course of courses) {
    const cat = course.category || 'General'
    if (!categoryMap.has(cat)) categoryMap.set(cat, [])

    const modules = await getModulesForCourse(course.id)
    let totalLessons = 0
    let totalDuration = 0
    for (const mod of modules) {
      const lessons = await getLessonsForModule(course.id, mod.id)
      totalLessons += lessons.length
      lessons.forEach((l) => { totalDuration += l.durationMinutes ?? 0 })
    }

    categoryMap.get(cat)!.push({
      id: course.id,
      code: course.code,
      title: course.title,
      summary: course.description,
      category: course.category,
      moduleCount: modules.length,
      lessonCount: totalLessons,
      durationLabel: formatDuration(totalDuration),
    })
  }

  return Array.from(categoryMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, courses]) => ({ name, courses }))
}

// ── Learning Record (user's progress across all training) ────

export type LearningRecordItem = {
  courseId: string
  code: string
  title: string
  category: string | null
  status: AssignmentStatus
  statusLabel: string
  statusTone: StatusTone
  completedLessons: number
  totalLessons: number
  progressPercent: number
  currentModuleTitle: string | null
  currentLessonTitle: string | null
  lastActivity: string | null
  lastActivityLabel: string
  dueAt: string | null
  dueLabel: string
  expirationTimestamp: number | null
  daysRemaining: number | null
  isExpired: boolean
  durationLabel: string
}

export async function getLearningRecord(userId: string): Promise<LearningRecordItem[]> {
  const assignments = await getAssignmentsForUser(userId)
  const items: LearningRecordItem[] = []

  for (const assignment of assignments) {
    if (assignment.status === 'EXPIRED') continue

    const course = await getCourseById(assignment.courseId)
    if (!course) continue

    const modules = await getModulesForCourse(course.id)
    const progressData = await getLessonProgressForUser(userId, course.id)
    const progressMap = new Map(progressData.map((p) => [p.lessonId, p]))
    const expirationTimestamp = dueTimestamp(assignment.dueAt)
    const expirationDiff = expirationTimestamp ? expirationTimestamp - Date.now() : null

    let totalLessons = 0
    let completedLessons = 0
    let totalDuration = 0
    let currentModuleTitle: string | null = null
    let currentLessonTitle: string | null = null
    let lastActivity: string | null = null

    for (const mod of modules) {
      const lessons = await getLessonsForModule(course.id, mod.id)
      for (const lesson of lessons) {
        totalLessons++
        totalDuration += lesson.durationMinutes ?? 0
        const progress = progressMap.get(lesson.id)

        if (progress?.status === 'COMPLETED') {
          completedLessons++
        } else if (progress?.status === 'IN_PROGRESS' && !currentLessonTitle) {
          currentModuleTitle = mod.title
          currentLessonTitle = lesson.title
        } else if (!progress && !currentLessonTitle && completedLessons < totalLessons) {
          currentModuleTitle = mod.title
          currentLessonTitle = lesson.title
        }

        if (progress?.lastViewedAt) {
          if (!lastActivity || new Date(progress.lastViewedAt) > new Date(lastActivity)) {
            lastActivity = progress.lastViewedAt
          }
        }
      }
    }

    const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    items.push({
      courseId: course.id,
      code: course.code,
      title: course.title,
      category: course.category,
      status: assignment.status,
      statusLabel: assignmentLabel(assignment.status),
      statusTone: assignmentTone(assignment.status),
      completedLessons,
      totalLessons,
      progressPercent,
      currentModuleTitle,
      currentLessonTitle,
      lastActivity,
      lastActivityLabel: lastActivity ? formatDate(lastActivity) : 'No activity',
      dueAt: assignment.dueAt,
      dueLabel: assignment.dueAt ? `Due ${formatDate(assignment.dueAt)}` : 'No deadline',
      expirationTimestamp,
      daysRemaining: expirationDiff === null ? null : Math.ceil(expirationDiff / (1000 * 60 * 60 * 24)),
      isExpired: expirationDiff === null ? false : expirationDiff < 0,
      durationLabel: formatDuration(totalDuration),
    })
  }

  // Sort: in-progress first, then assigned, then completed
  return items.sort((a, b) => {
    const priority: Record<string, number> = { IN_PROGRESS: 0, ASSIGNED: 1, OVERDUE: 2, COMPLETED: 3 }
    return (priority[a.status] ?? 5) - (priority[b.status] ?? 5)
  })
}

// ── Course Detail ────────────────────────────────────────────

export async function getCourseDetail(courseCode: string, user: SessionUser): Promise<CourseDetail | null> {
  const course = await getCourseByCode(courseCode)
  if (!course) return null

  const modules = await getModulesForCourse(course.id)
  const assignment = await getAssignmentForUserCourse(user.id, course.id)

  if (user.role === 'LEARNER' && course.visibility !== 'PUBLIC' && !isLearnerVisibleAssignment(assignment ?? undefined)) {
    return null
  }

  const progressData = await getLessonProgressForUser(user.id, course.id)
  const progressMap = new Map(progressData.map((p) => [p.lessonId, p]))
  const assessments = await getAssessmentsForCourse(course.id)
  const certificates = await getCertificatesForUser(user.id)
  const courseCertificate = certificates.find((c) => c.courseId === course.id) ?? null

  // Fetch all assessment attempts for the user in this course
  const attemptsSnapshot = await adminDb
    .collection('assessment_attempts')
    .where('userId', '==', user.id)
    .where('courseId', '==', course.id)
    .get()
  const userAttempts = attemptsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as AssessmentAttempt)

  // ── Separate pre-test and post-test from module-level assessments ──
  const preTestRaw = assessments.find(a => a.stage === 'PRE_TEST') ?? null
  const postTestRaw = assessments.find(a => a.stage === 'POST_TEST') ?? null
  const moduleAssessmentsAll = assessments.filter(a => a.stage === 'MODULE_QUIZ' || !a.stage)

  function buildTestView(assessment: Assessment | null): PrePostTestView | null {
    if (!assessment) return null
    const attempts = userAttempts.filter(att => att.assessmentId === assessment.id)
    const passed = attempts.some(att => att.passed)
    const isCompleted = attempts.length > 0
    const bestScore = attempts.length > 0 ? Math.max(...attempts.map(a => a.score)) : null
    return { ...assessment, isPassed: passed, isCompleted, bestScore, attemptCount: attempts.length }
  }

  const preTest = buildTestView(preTestRaw)
  const postTest = buildTestView(postTestRaw)

  let totalLessons = 0
  let completedLessons = 0
  let totalDuration = 0

  const moduleViews: CourseModuleView[] = []
  let isNextModuleLocked = false

  for (const mod of modules) {
    const lessons = await getLessonsForModule(course.id, mod.id)
    const moduleAssessments = moduleAssessmentsAll.filter((a) => a.moduleId === mod.id)

    // Current module is locked if a previous module had an unpassed assessment
    const isLocked = isNextModuleLocked

    const lessonViews: LessonView[] = lessons.map((lesson) => {
      const progress = progressMap.get(lesson.id)
      const status: LessonProgressState = progress?.status ?? 'NOT_STARTED'

      totalLessons++
      if (status === 'COMPLETED') completedLessons++
      totalDuration += lesson.durationMinutes ?? 0

      return {
        id: lesson.id,
        moduleId: mod.id,
        title: lesson.title,
        description: lesson.description,
        summary: lesson.summary ?? null,
        lessonType: lesson.lessonType,
        contentBody: lesson.contentBody ?? null,
        slideDeckUrl: lesson.slideDeckUrl ?? null,
        resourceUrl: lesson.resourceUrl ?? null,
        durationMinutes: lesson.durationMinutes,
        durationLabel: formatDuration(lesson.durationMinutes),
        isRequired: lesson.isRequired,
        streamVideoUrl: lesson.streamVideoUrl,
        streamEmbedUrl: lesson.streamEmbedUrl,
        streamVideoId: lesson.streamVideoId,
        progressStatus: status,
        progressLabel: progressLabel(status),
        progressTone: progressTone(status),
      }
    })

    const modCompleted = lessonViews.filter((l) => l.progressStatus === 'COMPLETED').length
    const modTotal = lessonViews.length
    const modPercent = modTotal > 0 ? Math.round((modCompleted / modTotal) * 100) : 0

    // Determine if the next module should be locked
    let passedAllAssessments = true
    const mappedAssessments = moduleAssessments.map(assessment => {
      const attempts = userAttempts.filter(att => att.assessmentId === assessment.id)
      const passed = attempts.some(att => att.passed)
      const bestScore = attempts.length > 0 ? Math.max(...attempts.map(a => a.score)) : null

      if (!passed) {
        passedAllAssessments = false
      }

      return { ...assessment, isPassed: passed, bestScore, attemptCount: attempts.length }
    })

    if (!passedAllAssessments) {
      isNextModuleLocked = true
    }

    moduleViews.push({
      id: mod.id,
      title: mod.title,
      description: mod.description,
      sortOrder: mod.sortOrder,
      progressPercent: modPercent,
      progressLabel: `${modCompleted}/${modTotal} lessons complete`,
      lessons: lessonViews,
      assessments: mappedAssessments,
      isLocked,
    })
  }

  const overallPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  // ── Determine current training phase ──
  // Phase logic: PRE_TEST → TRAINING → POST_TEST → COMPLETED
  let currentPhase: CourseTrainingPhase = 'TRAINING'

  if (preTest && !preTest.isCompleted) {
    // Pre-test exists and has not been attempted yet
    currentPhase = 'PRE_TEST'
  } else if (completedLessons < totalLessons || totalLessons === 0) {
    // Training content still in progress
    currentPhase = 'TRAINING'
  } else if (postTest && !postTest.isPassed) {
    // All lessons complete, post-test exists but not passed
    currentPhase = 'POST_TEST'
  } else if (courseCertificate || (postTest?.isPassed) || (!postTest && completedLessons >= totalLessons && totalLessons > 0)) {
    // Certificate issued OR post-test passed OR no post-test and all lessons done
    currentPhase = 'COMPLETED'
  }

  return {
    id: course.id,
    code: course.code,
    title: course.title,
    description: course.description,
    category: course.category,
    status: course.status,
    isMandatory: course.isMandatory ?? false,
    visibility: course.visibility ?? 'PRIVATE',
    defaultDeadlineDays: course.defaultDeadlineDays ?? null,
    certificateExpiryDays: course.certificateExpiryDays ?? null,
    durationLabel: formatDuration(totalDuration),
    assignment: assignment ? {
      status: assignment.status,
      statusLabel: assignmentLabel(assignment.status),
      statusTone: assignmentTone(assignment.status),
      dueLabel: assignment.dueAt ? `Due ${formatDate(assignment.dueAt)}` : 'No due date',
      mandatoryLabel: assignment.mandatory ? 'Mandatory' : 'Optional',
      completedLabel: assignment.completedAt ? `Completed ${formatDate(assignment.completedAt)}` : null,
    } : null,
    progress: {
      completedLessons,
      totalLessons,
      percent: overallPercent,
      label: `${overallPercent}% complete (${completedLessons}/${totalLessons} lessons)`,
    },
    currentPhase,
    preTest,
    postTest,
    modules: moduleViews,
    certificate: courseCertificate,
  }
}

// ── Write Operations ─────────────────────────────────────────

export async function createCourse(data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  const ref = await adminDb.collection('courses').add({
    ...data,
    createdAt: now,
    updatedAt: now,
  })
  return ref.id
}

export async function updateCourse(courseId: string, data: Partial<Course>) {
  await adminDb.collection('courses').doc(courseId).update({
    ...data,
    updatedAt: new Date().toISOString(),
  })
}

export async function deleteCourse(courseId: string) {
  await adminDb.collection('courses').doc(courseId).delete()
}

export async function createModule(courseId: string, data: Omit<CourseModule, 'id' | 'courseId' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  const ref = await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .add({ ...data, courseId, createdAt: now, updatedAt: now })
  return ref.id
}

export async function createLesson(courseId: string, moduleId: string, data: Omit<Lesson, 'id' | 'moduleId' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  const ref = await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .doc(moduleId)
    .collection('lessons')
    .add({ ...data, moduleId, createdAt: now, updatedAt: now })
  return ref.id
}

export async function createAssignment(data: Omit<CourseAssignment, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  const ref = await adminDb.collection('assignments').add({
    ...data,
    createdAt: now,
    updatedAt: now,
  })
  return ref.id
}

export async function updateLessonProgress(
  userId: string,
  lessonId: string,
  courseId: string,
  data: Partial<LessonProgress>,
) {
  const docId = `${userId}_${lessonId}`
  const now = new Date().toISOString()
  const ref = adminDb.collection('lesson_progress').doc(docId)
  const existing = await ref.get()

  if (existing.exists) {
    await ref.update({ ...data, updatedAt: now })
  } else {
    await ref.set({
      userId,
      lessonId,
      courseId,
      status: 'NOT_STARTED',
      watchSeconds: null,
      lastViewedAt: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
      ...data,
    })
  }
}

export async function createAssessmentAttempt(data: Omit<AssessmentAttempt, 'id' | 'createdAt'>) {
  const now = new Date().toISOString()
  const ref = await adminDb.collection('assessment_attempts').add({
    ...data,
    createdAt: now,
  })
  return ref.id
}

export async function issueCertificate(data: Omit<Certificate, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  const ref = await adminDb.collection('certificates').add({
    ...data,
    createdAt: now,
    updatedAt: now,
  })
  return ref.id
}
