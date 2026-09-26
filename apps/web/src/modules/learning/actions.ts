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
          const requiredLessons = await prisma.lesson.findMany({
            where: { module: { courseId }, isRequired: true },
            select: { id: true },
          })
          await Promise.all(
            requiredLessons.map((l) =>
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
          issuedCert = await prisma.certificate.findFirst({
            where: { userId: user.id, courseId },
          })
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

async function checkAndUpdateCourseCompletion(userId: string, courseId: string) {
  const requiredLessons = await prisma.lesson.findMany({
    where: {
      module: { courseId },
      isRequired: true,
    },
    select: { id: true },
  })

  const totalRequired = requiredLessons.length
  let completedRequired = 0

  if (totalRequired > 0) {
    const completedProgress = await prisma.lessonProgress.count({
      where: {
        userId,
        lessonId: { in: requiredLessons.map((l) => l.id) },
        status: 'COMPLETED',
      },
    })
    completedRequired = completedProgress
  }

  const assessments = await prisma.assessment.findMany({
    where: { courseId },
  })

  const passedAttempts = assessments.length > 0 ? await prisma.assessmentAttempt.findMany({
    where: {
      userId,
      assessmentId: { in: assessments.map((a) => a.id) },
      passed: true,
    },
    select: { assessmentId: true },
  }) : []
  const passedSet = new Set(passedAttempts.map((a) => a.assessmentId))

  let postTestPassed = true
  let moduleQuizzesPassed = true
  let hasPostTest = false

  for (const assessment of assessments) {
    const stage = assessment.stage || 'MODULE_QUIZ'
    const passed = passedSet.has(assessment.id)

    if (stage === 'POST_TEST') {
      hasPostTest = true
      postTestPassed = passed
    } else if (stage === 'MODULE_QUIZ') {
      if (!passed) moduleQuizzesPassed = false
    }
  }

  const allLessonsCompleted = totalRequired === 0 || completedRequired >= totalRequired
  const allAssessmentsCompleted = moduleQuizzesPassed && postTestPassed
  const courseIsComplete = (hasPostTest && postTestPassed) || (allLessonsCompleted && allAssessmentsCompleted && (totalRequired > 0 || hasPostTest))

  if (hasPostTest && postTestPassed && requiredLessons.length > 0) {
    const completeDate = new Date()
    await Promise.all(
      requiredLessons.map((l) =>
        prisma.lessonProgress.upsert({
          where: { userId_lessonId: { userId, lessonId: l.id } },
          create: { userId, lessonId: l.id, status: 'COMPLETED', completedAt: completeDate },
          update: { status: 'COMPLETED', completedAt: completeDate },
        }).catch(() => null)
      )
    )
  }

  const assignment = await prisma.courseAssignment.findUnique({
    where: {
      courseId_userId: { courseId, userId },
    },
  })

  const now = new Date()

  if (assignment) {
    if (courseIsComplete) {
      if (assignment.status !== 'COMPLETED') {
        await prisma.courseAssignment.update({
          where: { id: assignment.id },
          data: {
            status: 'COMPLETED',
            completedAt: now,
          },
        })

        await logAuditAction({
          action: 'COURSE_COMPLETED',
          entityType: 'COURSE',
          entityId: courseId,
          actorUserId: userId,
        })
      }
    } else if (completedRequired > 0 && assignment.status === 'ASSIGNED') {
      await prisma.courseAssignment.update({
        where: { id: assignment.id },
        data: { status: 'IN_PROGRESS' },
      })
    }
  }

  if (courseIsComplete) {
    await autoIssueCertificate(userId, courseId)
  }
}

export async function autoIssueCertificate(userId: string, courseId: string, forceResendEmail: boolean = false) {
  try {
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
          const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://nafdac-qms-academy.vercel.app'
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

          // Congratulatory email directly and ONLY to the learner who earned the certificate
          await queueEmailNotification({
            recipientEmail: cleanEmail,
            subject: `🎉 Congratulations on Completing ${course?.title ?? 'QMS Course'}!`,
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
