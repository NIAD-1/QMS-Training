import { prisma } from '@/lib/prisma'
import { autoIssueCertificate, verifyCourseCompletionCriteria } from '@/modules/learning/actions'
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
  CourseAssignedLearner,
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

function safeOptionString(opt: any): string {
  if (typeof opt === 'string') return opt.trim()
  if (typeof opt === 'number') return String(opt)
  if (opt && typeof opt === 'object') {
    return (opt.text || opt.label || opt.option || opt.value || opt.title || JSON.stringify(opt)).trim()
  }
  return String(opt ?? '').trim()
}

function parseJsonArray(raw: any): string[] {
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

function safeIsoDate(val: any, fallback?: string): string | null {
  if (!val) return fallback ?? null
  if (typeof val === 'string') {
    const d = new Date(val)
    return isNaN(d.getTime()) ? (fallback ?? null) : d.toISOString()
  }
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? (fallback ?? null) : val.toISOString()
  }
  try {
    const d = new Date(val)
    return isNaN(d.getTime()) ? (fallback ?? null) : d.toISOString()
  } catch {
    return fallback ?? null
  }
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
    publishedAt: safeIsoDate(c.publishedAt),
    archivedAt: safeIsoDate(c.archivedAt),
    createdAt: safeIsoDate(c.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(c.updatedAt, new Date().toISOString())!,
  }
}

function mapModule(m: any): CourseModule {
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
    createdAt: safeIsoDate(l.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(l.updatedAt, new Date().toISOString())!,
  }
}

function mapAssignment(a: any): CourseAssignment {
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

function mapProgress(p: any): LessonProgress {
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
    createdAt: safeIsoDate(a.createdAt, new Date().toISOString())!,
    updatedAt: safeIsoDate(a.updatedAt, new Date().toISOString())!,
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
    submittedAt: safeIsoDate(a.submittedAt, new Date().toISOString())!,
    createdAt: safeIsoDate(a.createdAt, new Date().toISOString())!,
  }
}

function mapCertificate(c: any): Certificate {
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

const SOP_101_ID = '10101010-1010-4010-8010-101010101010'
const SOP_MODULE_ID = '20202020-2020-4020-8020-202020202020'
const SOP_LESSON_ID = '30303030-3030-4030-8030-303030303030'
const SOP_QUIZ_ID = '40404040-4040-4040-8040-404040404040'
const SOP_POSTTEST_ID = '50505050-5050-4050-8050-505050505050'

export async function ensureSop101CourseExists(): Promise<any> {
  try {
    const existing = await prisma.course.findFirst({
      where: {
        OR: [{ id: SOP_101_ID }, { code: 'SOP-101' }],
      },
    })
    if (existing) {
      if (existing.visibility === 'PUBLIC') {
        await prisma.course.update({
          where: { id: existing.id },
          data: { visibility: 'PRIVATE' },
        }).catch(() => null)
        existing.visibility = 'PRIVATE'
      }
      return existing
    }

    const adminUser = await prisma.user.findFirst({
      where: { role: 'ADMIN' },
      select: { id: true },
    })
    const creatorId = adminUser?.id || '00000000-0000-0000-0000-000000000001'

    const sopSections = [
      {
        title: "1. Leadership & Governance Accountability",
        badge: "GOVERNANCE & LEADERSHIP",
        body: "<p>The <strong>Director General (DG)</strong> is responsible for the overall adherence to the provisions of this SOP and shall personally preside over Stakeholders Engagement sessions.</p><p>Where designated, leadership adheres strictly to statutory quality protocols established by the Quality Management System Directorate.</p>",
        callout: "The Director General retains ultimate statutory accountability for stakeholders engagement integrity and strategic alignment."
      },
      {
        title: "2. Consultation Notice & Pre-Session Protocols",
        badge: "STATUTORY NOTICE",
        body: "<p>All scheduled stakeholders must receive formal notification at least <strong>10 working days</strong> prior to engagement dates.</p><p>Notice dossiers must contain the agenda, regulatory references, and designated directorate liaison officers.</p>",
        callout: "Minimum statutory notice period is 10 working days with pre-circulated agendas and regulatory citations."
      },
      {
        title: "3. Post-Engagement Resolution Timelines",
        badge: "REGULATORY TIMELINE",
        body: "<p>Resolutions arising from Stakeholders Engagement sessions shall be synthesized and published within <strong>15 working days</strong> following the conclusion of proceedings.</p><p>Action trackers must be distributed to all participating industry representatives and zonal offices.</p>",
        callout: "Binding resolutions must be distributed within 15 working days along with traceable action tracking matrices."
      },
      {
        title: "4. Quality Records & Archival Compliance",
        badge: "ISO 9001:2015 AUDIT",
        body: "<p>All records, minutes, signed attendance registers, and audio-visual recordings are controlled documents under <strong>ISO 9001:2015</strong> requirements.</p><p>Documents must be archived in the central QMS electronic document repository for a minimum statutory retention period of <strong>7 years</strong>.</p>",
        callout: "All engagement records are subject to regulatory audit and must be preserved for not less than 7 years."
      }
    ]

    const course = await prisma.course.create({
      data: {
        id: SOP_101_ID,
        code: 'SOP-101',
        title: 'SOP Regulations: Stakeholders Engagement',
        description: 'Standard Operating Procedure governing Stakeholders Engagement in NAFDAC Quality Operations, inter-directorate alignment, and statutory public consultations.',
        category: 'Regulatory Compliance & SOP',
        status: 'PUBLISHED',
        isMandatory: true,
        visibility: 'PRIVATE',
        defaultDeadlineDays: 180,
        createdById: creatorId,
        objectives: [
          'Master statutory accountability of the Director General and Directorate Officers',
          'Enforce the 10-day notice and 15-day resolution delivery deadlines',
          'Maintain ISO 9001:2015 compliance and audit-trail preservation for 7 years',
        ],
        modules: {
          create: [
            {
              id: SOP_MODULE_ID,
              title: 'Module 1: Stakeholders Engagement Framework & Protocols',
              description: 'Standard Operating Procedure governing executive and directorate engagement with external and internal regulated stakeholders.',
              sortOrder: 1,
              lessons: {
                create: [
                  {
                    id: SOP_LESSON_ID,
                    title: 'Stakeholders Engagement Interactive SOP Presentation',
                    description: 'Interactive executive reading of NAFDAC Stakeholders Engagement Standard Operating Procedure.',
                    lessonType: 'SMART_DECK',
                    contentBody: JSON.stringify(sopSections),
                    durationMinutes: 25,
                    sortOrder: 1,
                    isRequired: true,
                  },
                ],
              },
            },
          ],
        },
      },
    })

    // Create Module 1 Quiz
    await prisma.assessment.create({
      data: {
        id: SOP_QUIZ_ID,
        courseId: course.id,
        moduleId: SOP_MODULE_ID,
        stage: 'MODULE_QUIZ',
        title: 'Module 1: Stakeholders Engagement Assessment',
        instructions: 'Answer all 3 questions to demonstrate comprehension of the Stakeholders Engagement SOP.',
        passScore: 80,
        maxAttempts: 5,
        questions: {
          create: [
            {
              questionText: 'Under the provisions of the NAFDAC Stakeholders Engagement SOP, who holds overall executive responsibility to preside over statutory engagement sessions?',
              questionType: 'multiple_choice',
              answerOptions: [
                'Director General (DG)',
                'External Public Relations Consultant',
                'Zonal Quality Auditor',
                'Third-Party Media Facilitator'
              ],
              correctAnswer: 'Director General (DG)',
              explanation: 'Section 1 designates the Director General as personally presiding over Stakeholders Engagement sessions.',
              sortOrder: 1,
            },
            {
              questionText: 'What is the mandatory statutory timeline for publishing and distributing resolutions following the conclusion of an engagement session?',
              questionType: 'multiple_choice',
              answerOptions: [
                'Within 15 working days',
                'Within 30 calendar days',
                'Within 6 months',
                'Within 48 hours'
              ],
              correctAnswer: 'Within 15 working days',
              explanation: 'Section 3 requires resolutions to be synthesized and published within 15 working days.',
              sortOrder: 2,
            },
            {
              questionText: 'Under ISO 9001:2015 compliance protocols, what is the minimum statutory retention period for stakeholder engagement records and signed registers?',
              questionType: 'multiple_choice',
              answerOptions: [
                '7 years',
                '1 year',
                '2 years',
                '6 months'
              ],
              correctAnswer: '7 years',
              explanation: 'Section 4 mandates a minimum archival retention period of 7 years in the central QMS repository.',
              sortOrder: 3,
            },
          ],
        },
      },
    })

    // Create Final Certification Assessment (Post-Test)
    await prisma.assessment.create({
      data: {
        id: SOP_POSTTEST_ID,
        courseId: course.id,
        stage: 'POST_TEST',
        title: 'SOP Regulations: Final Certification Assessment',
        instructions: 'Complete the final assessment to certify your regulatory compliance.',
        passScore: 80,
        maxAttempts: 5,
        questions: {
          create: [
            {
              questionText: 'Who possesses statutory accountability for the overall adherence to the Stakeholders Engagement SOP?',
              questionType: 'multiple_choice',
              answerOptions: [
                'Director General (DG)',
                'Departmental Intern',
                'External Supplier',
                'Non-Governmental Observer'
              ],
              correctAnswer: 'Director General (DG)',
              explanation: 'Section 1 stipulates DG executive oversight.',
              sortOrder: 1,
            },
            {
              questionText: 'Within how many working days must resolutions be published following a session?',
              questionType: 'multiple_choice',
              answerOptions: [
                '15 working days',
                '60 working days',
                '90 calendar days',
                'No fixed duration'
              ],
              correctAnswer: '15 working days',
              explanation: 'Section 3 establishes the 15 working days timeline.',
              sortOrder: 2,
            },
            {
              questionText: 'What is the required retention period for archival records under ISO 9001:2015 requirements?',
              questionType: 'multiple_choice',
              answerOptions: [
                '7 years',
                '3 years',
                '1 year',
                'Indefinite without retention requirements'
              ],
              correctAnswer: '7 years',
              explanation: 'Section 4 dictates 7 years minimum archival.',
              sortOrder: 3,
            },
          ],
        },
      },
    })

    return course
  } catch (err) {
    console.warn('[ensureSop101CourseExists] Error:', err)
    return null
  }
}

export async function getCourseById(idOrCode: string): Promise<Course | null> {
  if (!idOrCode) return null
  if (idOrCode.toUpperCase() === 'SOP-101' || idOrCode === SOP_101_ID) {
    await ensureSop101CourseExists()
  }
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
  const trimmed = code.trim()
  const upperCode = trimmed.toUpperCase()
  if (upperCode === 'SOP-101') {
    await ensureSop101CourseExists()
  }
  try {
    let course = await prisma.course.findUnique({ where: { code: upperCode } })
    if (!course && trimmed !== upperCode) {
      course = await prisma.course.findUnique({ where: { code: trimmed } })
    }
    if (!course) {
      course = await prisma.course.findFirst({
        where: { code: { equals: trimmed, mode: 'insensitive' } },
      })
    }
    if (!course && UUID_REGEX.test(trimmed)) {
      course = await prisma.course.findUnique({ where: { id: trimmed } })
    }
    if (!course) return null
    return mapCourse(course)
  } catch (err) {
    console.warn(`[getCourseByCode] Warning looking up course ${code}:`, err)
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

export async function getAssignedUsersForCourse(courseId: string): Promise<CourseAssignedLearner[]> {
  if (!courseId || !UUID_REGEX.test(courseId)) return []
  try {
    const assignments = await prisma.courseAssignment.findMany({
      where: { courseId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
          },
        },
        assignedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { assignedAt: 'desc' },
    })

    return assignments.map((a) => {
      const isSelfEnrolled = a.assignedById === a.userId
      return {
        id: a.id,
        userId: a.userId,
        userName: a.user?.name || 'Unknown Officer',
        userEmail: a.user?.email || '',
        department: a.user?.department || null,
        mandatory: a.mandatory,
        status: a.status as AssignmentStatus,
        statusLabel: assignmentLabel(a.status as AssignmentStatus),
        statusTone: assignmentTone(a.status as AssignmentStatus),
        assignedAt: a.assignedAt ? a.assignedAt.toISOString() : a.createdAt.toISOString(),
        dueAt: a.dueAt ? a.dueAt.toISOString() : null,
        completedAt: a.completedAt ? a.completedAt.toISOString() : null,
        assignedById: a.assignedById,
        assignedByName: isSelfEnrolled ? 'Self-Enrolled' : (a.assignedBy?.name || 'Administrator'),
        isSelfEnrolled,
      }
    })
  } catch (err) {
    console.error('[getAssignedUsersForCourse] Error:', err)
    return []
  }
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
    // 1. Check if user has passed any POST_TEST, and ensure certificate is issued and emailed
    const passedPostTests = await prisma.assessmentAttempt.findMany({
      where: {
        userId,
        passed: true,
        assessment: { stage: 'POST_TEST' },
      },
      select: { courseId: true },
    })
    for (const pt of passedPostTests) {
      await autoIssueCertificate(userId, pt.courseId)
    }

    // 2. Fetch existing certificates for this user
    const certs = await prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: 'desc' },
    })

    // 3. Verification & self-healing: purge any premature certificate issued before completion criteria was met
    const validCerts: typeof certs = []
    for (const cert of certs) {
      const criteria = await verifyCourseCompletionCriteria(userId, cert.courseId)
      if (criteria.isComplete) {
        validCerts.push(cert)
      } else {
        console.warn(`[getCertificatesForUser] Removing premature certificate ${cert.certificateNumber} for user ${userId} on course ${cert.courseId}: ${criteria.reason}`)
        await prisma.certificate.delete({ where: { id: cert.id } }).catch(() => {})
        await prisma.courseAssignment.updateMany({
          where: { userId, courseId: cert.courseId, status: 'COMPLETED' },
          data: { status: 'IN_PROGRESS', completedAt: null },
        }).catch(() => {})
      }
    }

    return validCerts.map(mapCertificate)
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

    // Ensure the certificate is legitimately earned before returning
    const criteria = await verifyCourseCompletionCriteria(userId, courseId)
    if (!criteria.isComplete) {
      console.warn(`[getCertificateForUserCourse] Discarding premature certificate ${cert.certificateNumber} for user ${userId} on course ${courseId}: ${criteria.reason}`)
      await prisma.certificate.delete({ where: { id: cert.id } }).catch(() => {})
      return null
    }

    return mapCertificate(cert)
  } catch {
    return null
  }
}

// ── Catalogue & Learning Views ───────────────────────────────

export async function getCourseCatalog(userId: string): Promise<CourseCatalogItem[]> {
  const published = await prisma.course.findMany({
    where: {
      status: 'PUBLISHED',
      OR: [
        { visibility: 'PUBLIC' },
        ...(userId ? [{ assignments: { some: { userId } } }] : []),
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

  // Private courses can only be viewed by assigned users or administrators/supervisors/auditors
  if (course.visibility === 'PRIVATE' && !assignment) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    })
    const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR' || user?.role === 'AUDITOR'
    if (!isPrivileged) {
      return null
    }
  }

  const preTestRaw = assessments.find((a) => a.stage === 'PRE_TEST')
  const postTestRaw = assessments.find((a) => a.stage === 'POST_TEST')

  function buildTestView(raw: Assessment | undefined): PrePostTestView | null {
    if (!raw) return null
    const userAttempts = attempts.filter((at) => at.assessmentId === raw.id)
    const isPreTest = raw.stage === 'PRE_TEST'
    // Pre-test is a baseline diagnostic evaluation; once submitted, it fulfills the pre-training requirement
    const isPassed = isPreTest ? userAttempts.length > 0 : userAttempts.some((at) => at.passed)
    const isCompleted = isPreTest
      ? userAttempts.length > 0
      : (isPassed || (raw.maxAttempts !== null && userAttempts.length >= raw.maxAttempts))
    const bestScore = userAttempts.length > 0 ? Math.max(...userAttempts.map((at) => at.score)) : null

    return {
      ...raw,
      isPassed,
      isCompleted,
      bestScore,
      attemptCount: userAttempts.length,
    }
  }

  const preTest = buildTestView(preTestRaw)
  const postTest = buildTestView(postTestRaw)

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
      console.warn(`[getCourseDetail] Purging premature certificate for user ${userId} on course ${course.id} because post-test is not passed.`)
      await prisma.certificate.deleteMany({
        where: { userId, courseId: course.id },
      }).catch(() => {})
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
      console.warn(`[getCourseDetail] Purging premature certificate for user ${userId} on course ${course.id} because criteria not met: ${criteria.reason}`)
      await prisma.certificate.deleteMany({
        where: { userId, courseId: course.id },
      }).catch(() => {})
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
  const hasStartedLessons = completedLessons > 0 || userProgress.some((p) => p.status === 'IN_PROGRESS' || p.status === 'COMPLETED')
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
    lastActiveLessonId,
    preTest,
    postTest,
    modules: moduleViews,
    certificate,
  }
}
