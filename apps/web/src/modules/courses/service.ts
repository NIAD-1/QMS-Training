import { prisma } from '@/lib/prisma'
import { autoIssueCertificate, verifyCourseCompletionCriteria } from '@/modules/learning/actions'
import type {
  CourseCatalogItem,
  CourseDetail,
  CourseModuleView,
  LessonView,
  AssignmentStatus,
  LessonProgressState,
  StatusTone,
} from './types'
import {
  formatDuration,
  formatDate,
  assignmentLabel,
  assignmentTone,
  buildTestView,
} from './mappers'
import {
  getCourseById,
  getCourseModules,
  getLessonsForModule,
  getAssignmentsForUser,
  getUserProgressForCourse,
  getAttemptsForUser,
  getAssessmentsForCourse,
  getCertificateForUserCourse,
  getCertificatesForUser,
  ensureSop101CourseExists,
} from './repository'

// ── Course Catalog Service ────────────────────────────────────

export async function getCourseCatalog(userId: string): Promise<CourseCatalogItem[]> {
  const published = await prisma.course.findMany({
    where: {
      status: 'PUBLISHED',
      OR: [
        { visibility: 'PUBLIC' },
        { visibility: 'PRIVATE', assignments: { some: { userId } } },
      ],
    },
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
  const completedLessonIds = new Set(
    userProgress.filter((p) => p.status === 'COMPLETED').map((p) => p.lessonId),
  )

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
      visibility: course.visibility,
      isAssigned: Boolean(assignment),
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

// ── Public Catalog Service ───────────────────────────────────

export async function getPublicCatalogue() {
  const published = await prisma.course.findMany({
    where: {
      status: 'PUBLISHED',
      visibility: 'PUBLIC',
    },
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

// ── Mandatory Training Service ────────────────────────────────

export async function getMandatoryTrainingForUser(userId: string) {
  if (!userId) return []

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
  const completedLessonIds = new Set(
    userProgress.filter((p) => p.status === 'COMPLETED').map((p) => p.lessonId),
  )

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
      const daysRemaining = a.dueAt
        ? Math.max(0, Math.ceil((new Date(a.dueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
        : null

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

// ── Learning Records Service ──────────────────────────────────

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
  const completedLessonIds = new Set(
    userProgress.filter((p) => p.status === 'COMPLETED').map((p) => p.lessonId),
  )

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
      const daysRemaining = a.dueAt
        ? Math.max(0, Math.ceil((new Date(a.dueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
        : null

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

// ── Course Detail Orchestration Service ───────────────────────

export async function getCourseDetail(
  courseIdOrCode: string,
  userId: string,
  allowPreview = false,
): Promise<CourseDetail | null> {
  if (courseIdOrCode.toUpperCase() === 'SOP-101') await ensureSop101CourseExists()

  const identifier = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(courseIdOrCode)
    ? { OR: [{ id: courseIdOrCode }, { code: { equals: courseIdOrCode, mode: 'insensitive' as const } }] }
    : { code: { equals: courseIdOrCode, mode: 'insensitive' as const } }

  // Keep authorization in the database predicate so private, unassigned and
  // unpublished courses are never loaded on a learner's normal course route.
  const authorizedCourse = allowPreview
    ? await prisma.course.findFirst({ where: identifier })
    : await prisma.course.findFirst({
        where: {
          AND: [
            identifier,
            { status: 'PUBLISHED' },
            {
              OR: [
                { visibility: 'PUBLIC' },
                { visibility: 'PRIVATE', assignments: { some: { userId } } },
              ],
            },
          ],
        },
        select: { id: true },
      })
  if (!authorizedCourse) return null

  const course = await getCourseById(authorizedCourse.id)
  if (!course) return null

  // Execute child queries in parallel to eliminate waterfall latency
  const [modules, assignments, userProgress, attempts, assessments, initialCertificate] =
    await Promise.all([
      getCourseModules(course.id),
      getAssignmentsForUser(userId),
      getUserProgressForCourse(userId, course.id),
      getAttemptsForUser(userId, course.id),
      getAssessmentsForCourse(course.id),
      getCertificateForUserCourse(userId, course.id),
    ])

  let certificate = initialCertificate
  const assignment = assignments.find((a) => a.courseId === course.id) || null

  const preTestRaw = assessments.find((a) => a.stage === 'PRE_TEST')
  const postTestRaw = assessments.find((a) => a.stage === 'POST_TEST')

  const preTest = buildTestView(preTestRaw, attempts)
  const postTest = buildTestView(postTestRaw, attempts)

  // Certificate verification and auto-issuance
  if (postTest && postTest.isPassed) {
    if (!certificate) {
      await autoIssueCertificate(userId, course.id)
      certificate = await getCertificateForUserCourse(userId, course.id)
    } else {
      await autoIssueCertificate(userId, course.id)
    }
  } else if (postTest && !postTest.isPassed) {
    // If post-test exists and has not been passed, user MUST NOT have a certificate
    if (certificate) {
      console.warn(
        `[getCourseDetail] Purging premature certificate for user ${userId} on course ${course.id} because post-test is not passed.`,
      )
      await prisma.certificate
        .deleteMany({
          where: { userId, courseId: course.id },
        })
        .catch(() => {})
      certificate = null
    }
  } else if (!postTest) {
    // Course without post-test: certificate only valid if all lessons and module quizzes are 100% complete
    const criteria = await verifyCourseCompletionCriteria(userId, course.id)
    if (criteria.isComplete) {
      if (!certificate) {
        await autoIssueCertificate(userId, course.id)
        certificate = await getCertificateForUserCourse(userId, course.id)
      }
    } else if (certificate) {
      console.warn(
        `[getCourseDetail] Purging premature certificate for user ${userId} on course ${course.id} because criteria not met: ${criteria.reason}`,
      )
      await prisma.certificate
        .deleteMany({
          where: { userId, courseId: course.id },
        })
        .catch(() => {})
      certificate = null
    }
  }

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
        watchSeconds: p ? p.watchSeconds : null,
        lastViewedAt: p?.lastViewedAt ? p.lastViewedAt.toString() : null,
        progressStatus: pStatus,
        progressLabel:
          pStatus === 'COMPLETED' ? 'Completed' : pStatus === 'IN_PROGRESS' ? 'In Progress' : 'Not Started',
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

  const overallProgressPercent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  let currentPhase: CourseDetail['currentPhase'] = 'TRAINING'
  const hasStartedLessons =
    completedLessons > 0 ||
    userProgress.some((p) => p.status === 'IN_PROGRESS' || p.status === 'COMPLETED')

  if (postTest && postTest.isPassed) {
    currentPhase = 'COMPLETED'
  } else if (preTest && !preTest.isCompleted && !hasStartedLessons) {
    currentPhase = 'PRE_TEST'
  } else if (overallProgressPercent === 100) {
    if (postTest && !postTest.isPassed) {
      currentPhase = 'POST_TEST'
    } else {
      currentPhase = 'COMPLETED'
    }
  }

  // Cross-device resume: find the most recently viewed lesson from the database across all devices
  let lastActiveLessonId: string | null = null
  const progressWithViewDate = userProgress
    .filter((p) => p.lastViewedAt)
    .sort((a, b) => new Date(b.lastViewedAt!).getTime() - new Date(a.lastViewedAt!).getTime())

  if (progressWithViewDate.length > 0) {
    const targetLessonId = progressWithViewDate[0].lessonId
    const targetModule = moduleViews.find((m) => m.lessons.some((l) => l.id === targetLessonId))
    if (targetModule && !targetModule.isLocked) {
      lastActiveLessonId = targetLessonId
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
    assignment: assignment
      ? {
          status: assignment.status,
          statusLabel: assignmentLabel(assignment.status),
          statusTone: assignmentTone(assignment.status),
          dueLabel: assignment.dueAt ? `Due ${formatDate(assignment.dueAt)}` : 'No Deadline',
          mandatoryLabel: assignment.mandatory ? 'Mandatory' : 'Optional',
          completedLabel: assignment.completedAt ? `Completed ${formatDate(assignment.completedAt)}` : null,
        }
      : null,
    progress: {
      completedLessons,
      totalLessons,
      percent: overallProgressPercent,
      label: `${completedLessons}/${totalLessons} lessons completed`,
    },
    currentPhase,
    lastActiveLessonId,
    preTest,
    postTest,
    modules: moduleViews,
    certificate,
  }
}
