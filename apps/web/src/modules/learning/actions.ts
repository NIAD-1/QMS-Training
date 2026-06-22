'use server'

import { revalidatePath } from 'next/cache'

import { adminDb } from '@/lib/firebase-admin'
import { queueEmailNotification } from '@/lib/email-sender'
import { certificateIssuedTemplate } from '@/lib/email-templates'
import { requireUser } from '@/modules/auth/authorization'
import { logAuditAction } from '@/modules/audit/actions'
import type { AssessmentQuestion, LessonProgressState } from '@/modules/courses/types'

type AssessmentForGrading = {
  questions: AssessmentQuestion[]
  passScore: number
}

export async function markLessonProgressAction(
  courseId: string,
  lessonId: string,
  status: LessonProgressState,
  watchSeconds?: number,
) {
  const user = await requireUser()

  const docId = `${user.id}_${lessonId}`
  const now = new Date().toISOString()
  const ref = adminDb.collection('lesson_progress').doc(docId)
  const existing = await ref.get()

  const updateData: Record<string, unknown> = {
    status,
    lastViewedAt: now,
    updatedAt: now,
  }

  if (watchSeconds !== undefined) {
    updateData.watchSeconds = watchSeconds
  }

  if (status === 'COMPLETED') {
    updateData.completedAt = now
  }

  if (existing.exists) {
    // Don't regress from COMPLETED
    const currentStatus = existing.data()?.status
    if (currentStatus === 'COMPLETED' && status !== 'COMPLETED') {
      return { success: true, message: 'Already completed' }
    }
    await ref.update(updateData)
  } else {
    await ref.set({
      userId: user.id,
      lessonId,
      courseId,
      watchSeconds: watchSeconds ?? null,
      completedAt: status === 'COMPLETED' ? now : null,
      createdAt: now,
      ...updateData,
    })
  }

  // Check if course is fully complete → update assignment
  await checkAndUpdateCourseCompletion(user.id, courseId)

  if (status === 'COMPLETED') {
    await logAuditAction({
      action: 'LESSON_COMPLETED',
      entityType: 'LESSON',
      entityId: lessonId,
      actorUserId: user.id,
      metadata: { courseId, watchSeconds }
    })
  }

  revalidatePath(`/courses`)
  return { success: true }
}

export async function submitAssessmentAction(courseId: string, assessmentId: string, answers: Record<string, string>) {
  const user = await requireUser()
  const now = new Date().toISOString()

  // 1. Fetch the assessment to grade it
  const assessmentDoc = await adminDb.collection('assessments').doc(assessmentId).get()
  if (!assessmentDoc.exists) return { error: 'Assessment not found' }
  const assessment = assessmentDoc.data() as AssessmentForGrading

  // 2. Grade the answers
  let correctCount = 0
  const gradedAnswers = assessment.questions.map((q) => {
    const selectedAnswer = answers[q.id] || ''
    const isCorrect = selectedAnswer === q.correctAnswer
    if (isCorrect) correctCount++
    return {
      questionId: q.id,
      selectedAnswer,
      isCorrect
    }
  })

  const score = assessment.questions.length > 0 
    ? Math.round((correctCount / assessment.questions.length) * 100) 
    : 0
  const passed = score >= assessment.passScore

  // 3. Determine attempt number
  const prevAttempts = await adminDb
    .collection('assessment_attempts')
    .where('userId', '==', user.id)
    .where('assessmentId', '==', assessmentId)
    .get()
  const attemptNumber = prevAttempts.size + 1

  // 4. Save the attempt
  const attemptRef = await adminDb.collection('assessment_attempts').add({
    assessmentId,
    courseId,
    userId: user.id,
    attemptNumber,
    score,
    passed,
    answers: gradedAnswers,
    submittedAt: now,
    createdAt: now
  })

  // 5. Update course completion if passed
  if (passed) {
    await checkAndUpdateCourseCompletion(user.id, courseId)
  }

  await logAuditAction({
    action: passed ? 'ASSESSMENT_PASSED' : 'ASSESSMENT_FAILED',
    entityType: 'ASSESSMENT',
    entityId: assessmentId,
    actorUserId: user.id,
    metadata: { courseId, score, attemptNumber }
  })

  revalidatePath(`/courses`)
  revalidatePath(`/courses/${courseId}`)
  
  return { success: true, passed, score, attemptId: attemptRef.id }
}

async function checkAndUpdateCourseCompletion(userId: string, courseId: string) {
  // Get all lessons for the course
  const modulesSnapshot = await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .get()

  let totalRequired = 0
  let completedRequired = 0

  for (const modDoc of modulesSnapshot.docs) {
    const lessonsSnapshot = await adminDb
      .collection('courses')
      .doc(courseId)
      .collection('modules')
      .doc(modDoc.id)
      .collection('lessons')
      .where('isRequired', '==', true)
      .get()

    totalRequired += lessonsSnapshot.size

    for (const lessonDoc of lessonsSnapshot.docs) {
      const progressDoc = await adminDb
        .collection('lesson_progress')
        .doc(`${userId}_${lessonDoc.id}`)
        .get()

      if (progressDoc.exists && progressDoc.data()?.status === 'COMPLETED') {
        completedRequired++
      }
    }
  }

  // Check Assessments — separate post-test from module quizzes
  const assessmentsSnapshot = await adminDb
    .collection('assessments')
    .where('courseId', '==', courseId)
    .get()
  
  let postTestPassed = true  // default true if no post-test exists
  let moduleQuizzesPassed = true
  let hasPostTest = false

  for (const assessmentDoc of assessmentsSnapshot.docs) {
    const assessmentData = assessmentDoc.data()
    const stage = assessmentData.stage || 'MODULE_QUIZ'

    const attemptsSnapshot = await adminDb
      .collection('assessment_attempts')
      .where('userId', '==', userId)
      .where('assessmentId', '==', assessmentDoc.id)
      .where('passed', '==', true)
      .limit(1)
      .get()
    
    const passed = !attemptsSnapshot.empty

    if (stage === 'POST_TEST') {
      hasPostTest = true
      postTestPassed = passed
    } else if (stage === 'MODULE_QUIZ') {
      if (!passed) moduleQuizzesPassed = false
    }
    // PRE_TEST only requires completion, not passing — skip
  }

  const allLessonsCompleted = totalRequired === 0 || completedRequired >= totalRequired
  const allAssessmentsCompleted = moduleQuizzesPassed && postTestPassed
  const courseIsComplete = allLessonsCompleted && allAssessmentsCompleted && (totalRequired > 0 || hasPostTest)

  // Update assignment status
  const assignmentSnapshot = await adminDb
    .collection('assignments')
    .where('userId', '==', userId)
    .where('courseId', '==', courseId)
    .limit(1)
    .get()

  if (!assignmentSnapshot.empty) {
    const assignmentDoc = assignmentSnapshot.docs[0]
    const now = new Date().toISOString()

    if (courseIsComplete) {
      const currentStatus = assignmentDoc.data().status
      if (currentStatus !== 'COMPLETED') {
        await assignmentDoc.ref.update({
          status: 'COMPLETED',
          completedAt: now,
          updatedAt: now,
        })

        await logAuditAction({
          action: 'COURSE_COMPLETED',
          entityType: 'COURSE',
          entityId: courseId,
          actorUserId: userId
        })
      }
    } else if (completedRequired > 0) {
      const currentStatus = assignmentDoc.data().status
      if (currentStatus === 'ASSIGNED') {
        await assignmentDoc.ref.update({
          status: 'IN_PROGRESS',
          updatedAt: now,
        })
      }
    }
  }

  // Always attempt certificate issuance when course is complete
  // (autoIssueCertificate checks for duplicates internally)
  if (courseIsComplete) {
    await autoIssueCertificate(userId, courseId)
  }
}

async function autoIssueCertificate(userId: string, courseId: string) {
  // Check if certificate already exists
  const existingCert = await adminDb
    .collection('certificates')
    .where('userId', '==', userId)
    .where('courseId', '==', courseId)
    .limit(1)
    .get()

  if (!existingCert.empty) return

  // Get course for expiry settings
  const courseDoc = await adminDb.collection('courses').doc(courseId).get()
  const courseData = courseDoc.data()
  const certificateExpiryDays = courseData?.certificateExpiryDays as number | null

  const now = new Date()
  const expiresAt = certificateExpiryDays
    ? new Date(now.getTime() + certificateExpiryDays * 24 * 60 * 60 * 1000).toISOString()
    : null

  const certNumber = `NAFDAC-${courseData?.code || 'QMS'}-${Date.now().toString(36).toUpperCase()}`
  const verificationToken = crypto.randomUUID()

  await adminDb.collection('certificates').add({
    userId,
    courseId,
    certificateNumber: certNumber,
    verificationToken,
    issuedAt: now.toISOString(),
    expiresAt,
    revokedAt: null,
    revokedById: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  })

  await logAuditAction({
    action: 'CERTIFICATE_ISSUED',
    entityType: 'CERTIFICATE',
    entityId: certNumber,
    actorUserId: userId,
    metadata: { courseId }
  })

  // Queue email notification
  const userDoc = await adminDb.collection('users').doc(userId).get()
  const u = userDoc.data()
  if (u?.email) {
    const verifyUrl = process.env.NEXT_PUBLIC_APP_URL
      ? `${process.env.NEXT_PUBLIC_APP_URL}/verify/${verificationToken}`
      : `https://qlms.netlify.app/verify/${verificationToken}`
    const emailBody = certificateIssuedTemplate(u.name || 'Learner', courseData?.title ?? 'QMS Course', certNumber, verifyUrl)
    await queueEmailNotification(adminDb, userId, u.email, `Certificate Issued: ${courseData?.title ?? 'QMS Course'}`, emailBody, { certificateId: certNumber })
  }
}

export async function updateWatchProgressAction(
  lessonId: string,
  courseId: string,
  watchSeconds: number,
) {
  const user = await requireUser()

  const docId = `${user.id}_${lessonId}`
  const now = new Date().toISOString()
  const ref = adminDb.collection('lesson_progress').doc(docId)
  const existing = await ref.get()

  if (existing.exists) {
    const currentStatus = existing.data()?.status
    if (currentStatus !== 'COMPLETED') {
      await ref.update({
        watchSeconds,
        lastViewedAt: now,
        status: 'IN_PROGRESS',
        updatedAt: now,
      })
    }
  } else {
    await ref.set({
      userId: user.id,
      lessonId,
      courseId,
      status: 'IN_PROGRESS' as LessonProgressState,
      watchSeconds,
      lastViewedAt: now,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    })
  }

  return { success: true }
}
