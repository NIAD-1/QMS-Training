'use server'

import { revalidatePath } from 'next/cache'
import crypto from 'crypto'

import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { certificateIssuedTemplate } from '@/lib/email-templates'
import { requireUser } from '@/modules/auth/authorization'
import { logAuditAction } from '@/modules/audit/actions'
import type { LessonProgressState } from '@/modules/courses/types'

export async function markLessonProgressAction(
  courseId: string,
  lessonId: string,
  status: LessonProgressState,
  watchSeconds?: number,
) {
  try {
    const user = await requireUser()

    const targetCourse = await prisma.course.findUnique({
      where: { id: courseId },
      select: { visibility: true },
    })
    if (targetCourse?.visibility === 'PRIVATE') {
      const isPrivileged = user.role === 'ADMIN' || user.role === 'SUPERVISOR' || user.role === 'AUDITOR'
      if (!isPrivileged) {
        const assignment = await prisma.courseAssignment.findUnique({
          where: { courseId_userId: { courseId, userId: user.id } },
        })
        if (!assignment) {
          return { success: false, error: 'Course is private and has not been assigned to you' }
        }
      }
    }

    const existing = await prisma.lessonProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId,
        },
      },
    })

    if (existing?.status === 'COMPLETED' && status !== 'COMPLETED') {
      return { success: true, message: 'Already completed' }
    }

    const now = new Date()

    await prisma.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId,
        },
      },
      create: {
        userId: user.id,
        lessonId,
        status,
        watchSeconds: watchSeconds ?? null,
        lastViewedAt: now,
        completedAt: status === 'COMPLETED' ? now : null,
      },
      update: {
        status,
        lastViewedAt: now,
        ...(watchSeconds !== undefined && { watchSeconds }),
        ...(status === 'COMPLETED' && { completedAt: now }),
      },
    })

    try {
      await checkAndUpdateCourseCompletion(user.id, courseId)
    } catch (err) {
      console.error('Non-critical: checkAndUpdateCourseCompletion error in markLessonProgressAction:', err)
    }

    if (status === 'COMPLETED') {
      try {
        await logAuditAction({
          action: 'LESSON_COMPLETED',
          entityType: 'LESSON',
          entityId: lessonId,
          actorUserId: user.id,
          metadata: { courseId, watchSeconds },
        })
      } catch (err) {
        console.error('Non-critical: logAuditAction error in markLessonProgressAction:', err)
      }
    }

    try {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { code: true },
      })

      revalidatePath('/courses')
      revalidatePath(`/courses/${courseId}`)
      if (course?.code) {
        revalidatePath(`/courses/${course.code}`)
      }
      revalidatePath('/dashboard')
    } catch (err) {
      console.warn('Non-critical: revalidation error in markLessonProgressAction:', err)
    }

    return { success: true }
  } catch (err: any) {
    console.error('markLessonProgressAction failed:', err)
    return { success: false, error: err?.message || 'Failed to update lesson progress' }
  }
}

export async function submitAssessmentAction(courseId: string, assessmentId: string, answers: Record<string, string>) {
  try {
    const user = await requireUser()
    const now = new Date()

    const assessment = await prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        questions: { orderBy: { sortOrder: 'asc' } },
        course: { select: { id: true, visibility: true } },
      },
    })

    if (!assessment) {
      return { success: false, error: 'Assessment not found', passed: false, score: 0 }
    }

    if (assessment.course?.visibility === 'PRIVATE') {
      const isPrivileged = user.role === 'ADMIN' || user.role === 'SUPERVISOR' || user.role === 'AUDITOR'
      if (!isPrivileged) {
        const assignment = await prisma.courseAssignment.findUnique({
          where: { courseId_userId: { courseId: assessment.course.id, userId: user.id } },
        })
        if (!assignment) {
          return { success: false, error: 'Course is private and has not been assigned to you', passed: false, score: 0 }
        }
      }
    }

    const questions = assessment.questions || []
    let correctCount = 0

    const gradedAnswers = questions.map((q) => {
      const selectedAnswer = (answers[q.id] || '').trim()
      const correctAnswer = (q.correctAnswer || '').trim()
      const isCorrect = selectedAnswer.toLowerCase() === correctAnswer.toLowerCase()
      if (isCorrect) correctCount++
      return {
        questionId: q.id,
        selectedAnswer,
        isCorrect,
      }
    })

    // If assessment has 0 questions, auto-pass with 100%
    const score = questions.length > 0
      ? Math.round((correctCount / questions.length) * 100)
      : 100
    const isPreTest = assessment.stage === 'PRE_TEST'
    const passed = isPreTest ? true : (questions.length > 0 ? score >= assessment.passScore : true)

    let attemptNumber = 1
    try {
      const prevAttemptsCount = await prisma.assessmentAttempt.count({
        where: { userId: user.id, assessmentId },
      })
      attemptNumber = prevAttemptsCount + 1
    } catch {
      attemptNumber = 1
    }

    let attemptId = ''
    try {
      const attempt = await prisma.assessmentAttempt.create({
        data: {
          assessmentId,
          courseId,
          userId: user.id,
          attemptNumber,
          score,
          passed,
          submittedAt: now,
          answers: {
            create: gradedAnswers,
          },
        },
      })
      attemptId = attempt.id
    } catch (attemptErr) {
      console.error('Non-critical: Failed to save assessment attempt details:', attemptErr)
    }

    let issuedCert: any = null
    if (passed) {
      if (assessment.stage === 'POST_TEST') {
        // When Final Post-Test is passed, satisfy all course requirements and issue certificate immediately
        try {
          const allCourseLessons = await prisma.lesson.findMany({
            where: { module: { courseId } },
            select: { id: true },
          })
          await Promise.all(
            allCourseLessons.map((l) =>
              prisma.lessonProgress.upsert({
                where: { userId_lessonId: { userId: user.id, lessonId: l.id } },
                create: { userId: user.id, lessonId: l.id, status: 'COMPLETED', completedAt: now },
                update: { status: 'COMPLETED', completedAt: now },
              }).catch(() => null)
            )
          )

          await prisma.courseAssignment.upsert({
            where: { courseId_userId: { courseId, userId: user.id } },
            create: {
              userId: user.id,
              courseId,
              assignedById: user.id,
              mandatory: true,
              status: 'COMPLETED',
              completedAt: now,
            },
            update: {
              status: 'COMPLETED',
              completedAt: now,
            },
          }).catch(() => null)

          issuedCert = await autoIssueCertificate(user.id, courseId)
        } catch (certErr) {
          console.error('Error auto-issuing certificate on post-test passed:', certErr)
        }
      } else {
        try {
          await checkAndUpdateCourseCompletion(user.id, courseId)
          const criteria = await verifyCourseCompletionCriteria(user.id, courseId)
          if (criteria.isComplete) {
            issuedCert = await prisma.certificate.findFirst({
              where: { userId: user.id, courseId },
            })
          }
        } catch (err) {
          console.error('Non-critical: checkAndUpdateCourseCompletion error in submitAssessmentAction:', err)
        }
      }
    }

    try {
      await logAuditAction({
        action: passed ? 'ASSESSMENT_PASSED' : 'ASSESSMENT_FAILED',
        entityType: 'ASSESSMENT',
        entityId: assessmentId,
        actorUserId: user.id,
        metadata: { courseId, score, attemptNumber },
      })
    } catch (err) {
      console.error('Non-critical: logAuditAction error in submitAssessmentAction:', err)
    }

    try {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { code: true },
      })

      revalidatePath('/courses')
      revalidatePath(`/courses/${courseId}`)
      if (course?.code) {
        revalidatePath(`/courses/${course.code}`)
      }
      revalidatePath('/dashboard')
    } catch (err) {
      console.warn('Non-critical: revalidation error in submitAssessmentAction:', err)
    }

    return {
      success: true,
      passed,
      score,
      attemptId,
      certificate: issuedCert ? {
        id: issuedCert.id,
        userId: issuedCert.userId,
        courseId: issuedCert.courseId,
        certificateNumber: issuedCert.certificateNumber,
        verificationToken: issuedCert.verificationToken,
        issuedAt: issuedCert.issuedAt instanceof Date ? issuedCert.issuedAt.toISOString() : String(issuedCert.issuedAt),
        expiresAt: issuedCert.expiresAt ? (issuedCert.expiresAt instanceof Date ? issuedCert.expiresAt.toISOString() : String(issuedCert.expiresAt)) : null,
        revokedAt: null,
      } : null,
    }
  } catch (err: any) {
    console.error('submitAssessmentAction error:', err)
    return { success: false, error: err?.message || 'Failed to submit assessment', passed: false, score: 0 }
  }
}

export interface CourseCompletionCheckResult {
  isComplete: boolean
  reason?: string
  totalLessons: number
  completedLessons: number
  hasPostTest: boolean
  postTestPassed: boolean
  moduleQuizzesTotal: number
  moduleQuizzesPassed: number
}

export async function verifyCourseCompletionCriteria(
  userId: string,
  courseId: string
): Promise<CourseCompletionCheckResult> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      modules: {
        include: {
          lessons: {
            select: { id: true, isRequired: true, sortOrder: true },
          },
        },
      },
      assessments: {
        select: { id: true, stage: true, moduleId: true, passScore: true, _count: { select: { questions: true } } },
      },
      trainingSessions: {
        where: { status: { not: 'CANCELLED' } },
        select: { id: true },
      },
    },
  })

  if (!course) {
    return {
      isComplete: false,
      reason: 'Course not found',
      totalLessons: 0,
      completedLessons: 0,
      hasPostTest: false,
      postTestPassed: false,
      moduleQuizzesTotal: 0,
      moduleQuizzesPassed: 0,
    }
  }

  // Collect all lessons across all modules in the course
  const allLessons = course.modules.flatMap((m) => m.lessons)
  const totalLessons = allLessons.length

  if (totalLessons === 0) {
    return {
      isComplete: false,
      reason: 'Course has no lessons configured',
      totalLessons: 0,
      completedLessons: 0,
      hasPostTest: false,
      postTestPassed: false,
      moduleQuizzesTotal: 0,
      moduleQuizzesPassed: 0,
    }
  }

  // All lessons that must be completed:
  // In QMS compliance academy, any lesson not explicitly marked optional (isRequired !== false) is required.
  // If no lessons are marked isRequired !== false, all lessons are required.
  const requiredLessons = allLessons.filter((l) => l.isRequired !== false)
  const targetLessons = requiredLessons.length > 0 ? requiredLessons : allLessons

  const completedProgress = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lessonId: { in: targetLessons.map((l) => l.id) },
      status: 'COMPLETED',
    },
    select: { lessonId: true },
  })

  const completedLessons = completedProgress.length
  const allLessonsCompleted = completedLessons >= targetLessons.length

  // Categorize assessments
  const assessments = course.assessments || []
  const postTestAssessment = assessments.find((a) => a.stage === 'POST_TEST' && a._count.questions > 0)
  const moduleQuizAssessments = assessments.filter((a) => a.stage === 'MODULE_QUIZ' && a._count.questions > 0)

  const hasPostTest = !!postTestAssessment
  const moduleQuizzesTotal = moduleQuizAssessments.length

  const passedAttempts = assessments.length > 0
    ? await prisma.assessmentAttempt.findMany({
        where: {
          userId,
          courseId,
          assessmentId: { in: assessments.map((a) => a.id) },
          passed: true,
        },
        select: { assessmentId: true },
      })
    : []

  const passedSet = new Set(passedAttempts.map((a) => a.assessmentId))
  const postTestPassed = hasPostTest ? passedSet.has(postTestAssessment.id) : false
  const moduleQuizzesPassedCount = moduleQuizAssessments.filter((q) => passedSet.has(q.id)).length
  const allModuleQuizzesPassed = moduleQuizAssessments.every((q) => passedSet.has(q.id))

  // A live course is not complete until the learner has verified attendance
  // for at least one non-cancelled session attached to it.
  if (course.trainingSessions.length > 0) {
    const attendance = await prisma.trainingAttendance.findFirst({
      where: { userId, sessionId: { in: course.trainingSessions.map((session) => session.id) } },
      select: { id: true },
    })
    if (!attendance) {
      return {
        isComplete: false,
        reason: 'Live session attendance has not been verified',
        totalLessons,
        completedLessons,
        hasPostTest,
        postTestPassed,
        moduleQuizzesTotal,
        moduleQuizzesPassed: moduleQuizzesPassedCount,
      }
    }
  }

  // CRITICAL VALIDATION:
  // Rule 1: If course has a POST_TEST, passing the post-test is STRICTLY MANDATORY!
  // No certificate or completion can EVER be awarded without passing the post-test.
  if (hasPostTest) {
    if (!postTestPassed) {
      return {
        isComplete: false,
        reason: 'Final post-test has not been passed',
        totalLessons,
        completedLessons,
        hasPostTest: true,
        postTestPassed: false,
        moduleQuizzesTotal,
        moduleQuizzesPassed: moduleQuizzesPassedCount,
      }
    }

    // Trainee passed the Final Post-Test!
    // Auto-reconcile and backfill any missing lessons so the user progress is 100% complete
    if (!allLessonsCompleted && targetLessons.length > 0) {
      const now = new Date()
      await Promise.all(
        targetLessons.map((l) =>
          prisma.lessonProgress.upsert({
            where: { userId_lessonId: { userId, lessonId: l.id } },
            create: { userId, lessonId: l.id, status: 'COMPLETED', completedAt: now },
            update: { status: 'COMPLETED', completedAt: now },
          }).catch(() => null)
        )
      )
    }

    return {
      isComplete: true,
      totalLessons,
      completedLessons: targetLessons.length,
      hasPostTest: true,
      postTestPassed: true,
      moduleQuizzesTotal,
      moduleQuizzesPassed: moduleQuizzesPassedCount,
    }
  }

  // Rule 2: If course has NO post-test, ALL lessons across all modules and ALL module quizzes must be completed!
  if (!allLessonsCompleted) {
    return {
      isComplete: false,
      reason: `Not all lessons completed (${completedLessons}/${targetLessons.length})`,
      totalLessons,
      completedLessons,
      hasPostTest: false,
      postTestPassed: false,
      moduleQuizzesTotal,
      moduleQuizzesPassed: moduleQuizzesPassedCount,
    }
  }

  if (!allModuleQuizzesPassed) {
    return {
      isComplete: false,
      reason: `Not all module quizzes passed (${moduleQuizzesPassedCount}/${moduleQuizzesTotal})`,
      totalLessons,
      completedLessons,
      hasPostTest: false,
      postTestPassed: false,
      moduleQuizzesTotal,
      moduleQuizzesPassed: moduleQuizzesPassedCount,
    }
  }

  return {
    isComplete: true,
    totalLessons,
    completedLessons,
    hasPostTest: false,
    postTestPassed: false,
    moduleQuizzesTotal,
    moduleQuizzesPassed: moduleQuizzesPassedCount,
  }
}

export async function checkAndUpdateCourseCompletion(userId: string, courseId: string) {
  const criteria = await verifyCourseCompletionCriteria(userId, courseId)
  const now = new Date()

  const assignment = await prisma.courseAssignment.findUnique({
    where: { courseId_userId: { courseId, userId } },
  })

  if (criteria.isComplete) {
    if (assignment) {
      if (assignment.status !== 'COMPLETED') {
        await prisma.courseAssignment.update({
          where: { id: assignment.id },
          data: {
            status: 'COMPLETED',
            completedAt: assignment.completedAt || now,
          },
        })

        await logAuditAction({
          action: 'COURSE_COMPLETED',
          entityType: 'COURSE',
          entityId: courseId,
          actorUserId: userId,
        })
      }
    } else {
      await prisma.courseAssignment.create({
        data: {
          userId,
          courseId,
          assignedById: userId,
          mandatory: true,
          status: 'COMPLETED',
          completedAt: now,
        },
      }).catch(() => null)
    }

    return await autoIssueCertificate(userId, courseId)
  } else {
    // If the learner has NOT satisfied completion criteria:
    // 1. Correct any premature assignment completion back to IN_PROGRESS
    if (assignment && assignment.status === 'COMPLETED') {
      console.warn(`[checkAndUpdateCourseCompletion] Correcting premature assignment completion for user ${userId} in course ${courseId}. Reason: ${criteria.reason}`)
      await prisma.courseAssignment.update({
        where: { id: assignment.id },
        data: {
          status: criteria.completedLessons > 0 ? 'IN_PROGRESS' : 'ASSIGNED',
          completedAt: null,
        },
      }).catch(() => null)
    } else if (assignment && assignment.status === 'ASSIGNED' && criteria.completedLessons > 0) {
      await prisma.courseAssignment.update({
        where: { id: assignment.id },
        data: { status: 'IN_PROGRESS' },
      }).catch(() => null)
    }

    // 2. Remove any prematurely created certificate record from DB
    const prematureCert = await prisma.certificate.findFirst({
      where: { userId, courseId },
    })
    if (prematureCert) {
      console.warn(`[checkAndUpdateCourseCompletion] Purging premature certificate ${prematureCert.certificateNumber} for user ${userId} on course ${courseId}. Reason: ${criteria.reason}`)
      await prisma.certificate.delete({
        where: { id: prematureCert.id },
      }).catch((e) => console.error('Failed to clean up premature certificate:', e))
    }

    return null
  }
}

export async function autoIssueCertificate(userId: string, courseId: string, forceResendEmail: boolean = false) {
  try {
    // STRICT GUARD: Verify completion criteria before issuing any certificate or sending email
    const criteria = await verifyCourseCompletionCriteria(userId, courseId)
    if (!criteria.isComplete) {
      console.warn(`[autoIssueCertificate] Refusing to issue certificate for user ${userId} on course ${courseId}: ${criteria.reason}`)
      return null
    }

    let cert = await prisma.certificate.findFirst({
      where: { userId, courseId },
    })

    const course = await prisma.course.findUnique({
      where: { id: courseId },
    })

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!cert && course) {
      const certificateExpiryDays = course?.certificateExpiryDays ?? null
      const now = new Date()
      const expiresAt = certificateExpiryDays
        ? new Date(now.getTime() + certificateExpiryDays * 24 * 60 * 60 * 1000)
        : null

      const certNumber = `NAFDAC-${course?.code || 'QMS'}-${Date.now().toString(36).toUpperCase()}`
      const verificationToken = crypto.randomUUID()

      cert = await prisma.certificate.create({
        data: {
          userId,
          courseId,
          certificateNumber: certNumber,
          verificationToken,
          issuedAt: now,
          expiresAt,
        },
      })

      try {
        await logAuditAction({
          action: 'CERTIFICATE_ISSUED',
          entityType: 'CERTIFICATE',
          entityId: certNumber,
          actorUserId: userId,
          metadata: { courseId },
        })
      } catch (e) {}
    }

    const cleanEmail = user?.email?.trim().toLowerCase()
    if (cleanEmail && cert) {
      try {
        // Check if an email notification was already marked as SENT for this user
        const alreadySent = await prisma.emailNotification.findFirst({
          where: {
            recipientEmail: { equals: cleanEmail, mode: 'insensitive' },
            subject: { contains: 'Congratulations' },
            status: 'SENT',
          },
        })

        // 2-minute cooldown throttle on repeated attempts to prevent rapid reload spam
        const recentAttempt = await prisma.emailNotification.findFirst({
          where: {
            recipientEmail: { equals: cleanEmail, mode: 'insensitive' },
            subject: { contains: 'Congratulations' },
            queuedAt: { gte: new Date(Date.now() - 2 * 60 * 1000) },
          },
        })

        const shouldSend = forceResendEmail || (!alreadySent && !recentAttempt)

        if (shouldSend) {
          const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'
          const verifyUrl = `${baseUrl}/verify/${cert.verificationToken}`
          const displayName = user?.name && !user.name.includes('@')
            ? user.name
            : cleanEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())

          const emailBody = certificateIssuedTemplate(
            displayName,
            course?.title ?? 'QMS Course',
            cert.certificateNumber,
            verifyUrl,
          )

          // Official certificate issuance notification
          await queueEmailNotification({
            recipientEmail: cleanEmail,
            subject: `Certificate Issued: ${course?.title ?? 'QMS Course'}`,
            body: emailBody,
            userId,
            metadata: { certificateId: cert.certificateNumber, courseId },
          })
        }
      } catch (emailErr) {
        console.warn('Non-critical: queueEmailNotification error in autoIssueCertificate:', emailErr)
      }
    }

    return cert || null
  } catch (err) {
    console.error('Non-critical: autoIssueCertificate failed:', err)
    return null
  }
}

export async function updateWatchProgressAction(
  lessonId: string,
  courseId: string,
  watchSeconds: number,
) {
  const user = await requireUser()
  const now = new Date()

  const existing = await prisma.lessonProgress.findUnique({
    where: {
      userId_lessonId: {
        userId: user.id,
        lessonId,
      },
    },
  })

  if (existing?.status !== 'COMPLETED') {
    await prisma.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId,
        },
      },
      create: {
        userId: user.id,
        lessonId,
        status: 'IN_PROGRESS',
        watchSeconds,
        lastViewedAt: now,
      },
      update: {
        watchSeconds,
        lastViewedAt: now,
        status: 'IN_PROGRESS',
      },
    })
  }

  return { success: true }
}

export async function resetCourseProgressAction(courseId: string) {
  const user = await requireUser()

  try {
    const lessons = await prisma.lesson.findMany({
      where: { module: { courseId } },
      select: { id: true },
    })
    const lessonIds = lessons.map((l) => l.id)

    if (lessonIds.length > 0) {
      await prisma.lessonProgress.deleteMany({
        where: {
          userId: user.id,
          lessonId: { in: lessonIds },
        },
      })
    }

    await prisma.assessmentAttempt.deleteMany({
      where: {
        userId: user.id,
        courseId,
      },
    })

    await prisma.courseAssignment.updateMany({
      where: {
        userId: user.id,
        courseId,
      },
      data: {
        status: 'ASSIGNED',
        completedAt: null,
      },
    })

    await prisma.certificate.deleteMany({
      where: {
        userId: user.id,
        courseId,
      },
    })

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { code: true },
    })

    revalidatePath('/courses')
    revalidatePath(`/courses/${courseId}`)
    if (course?.code) {
      revalidatePath(`/courses/${course.code}`)
    }
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/progress')

    return { success: true, message: 'Course progress and assessment attempts have been reset.' }
  } catch (err: any) {
    console.error('resetCourseProgressAction error:', err)
    return { success: false, error: err?.message || 'Failed to reset course progress.' }
  }
}
