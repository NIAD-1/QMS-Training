import { prisma } from '@/lib/prisma'
import { autoIssueCertificate, verifyCourseCompletionCriteria } from '@/modules/learning/actions'
import type {
  Course,
  CourseModule,
  Lesson,
  CourseAssignment,
  LessonProgress,
  Assessment,
  AssessmentAttempt,
  Certificate,
  AssignmentStatus,
  CourseAssignedLearner,
} from './types'

// ── Entity Mappers & Formatters ──────────────────────────────
import {
  formatDuration,
  formatDate,
  assignmentLabel,
  assignmentTone,
  safeOptionString,
  parseJsonArray,
  safeIsoDate,
  mapCourse,
  mapModule,
  mapLesson,
  mapAssignment,
  mapProgress,
  mapAssessment,
  mapAttempt,
  mapCertificate,
  buildTestView,
} from './mappers'

export {
  formatDuration,
  formatDate,
  assignmentLabel,
  assignmentTone,
  safeOptionString,
  parseJsonArray,
  safeIsoDate,
  mapCourse,
  mapModule,
  mapLesson,
  mapAssignment,
  mapProgress,
  mapAssessment,
  mapAttempt,
  mapCertificate,
  buildTestView,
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
              questionType: 'MULTIPLE_CHOICE',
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
              questionType: 'MULTIPLE_CHOICE',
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
              questionType: 'MULTIPLE_CHOICE',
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
              questionType: 'MULTIPLE_CHOICE',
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
              questionType: 'MULTIPLE_CHOICE',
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
              questionType: 'MULTIPLE_CHOICE',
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

// ── Course Domain Services (Re-exported from ./service) ──────
export {
  getCourseCatalog,
  getPublicCatalogue,
  getMandatoryTrainingForUser,
  getLearningRecord,
  getCourseDetail,
} from "./service"

export const getModulesForCourse = getCourseModules
