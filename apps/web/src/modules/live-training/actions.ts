'use server'

import { revalidatePath } from 'next/cache'

import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { requireRole, requireUser } from '@/modules/auth/authorization'
import { getCourseById } from '@/modules/courses/repository'
import { createNotification } from '@/modules/notifications/repository'

import { getTrainingSessionById } from './repository'
import type { TrainingSessionStatus } from './types'

function parseDateTime(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return null
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed
}

function parseRating(value: FormDataEntryValue | null) {
  const rating = Number.parseInt(typeof value === 'string' ? value : '', 10)
  if (Number.isNaN(rating)) return null
  return Math.min(5, Math.max(1, rating))
}

export async function createTrainingSessionAction(courseId: string, formData: FormData): Promise<void> {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const summary = (formData.get('summary') as string)?.trim() || null
  const startsAt = parseDateTime(formData.get('startsAt'))
  const endsAt = parseDateTime(formData.get('endsAt'))
  const timezone = (formData.get('timezone') as string)?.trim() || 'Africa/Lagos'
  const organizerName = (formData.get('organizerName') as string)?.trim() || null
  const teamsJoinUrl = (formData.get('teamsJoinUrl') as string)?.trim() || null
  const teamsMeetingId = (formData.get('teamsMeetingId') as string)?.trim() || null
  const attendanceCode = (formData.get('attendanceCode') as string)?.trim().toUpperCase() || null

  if (!title || !startsAt) {
    return
  }

  const session = await prisma.trainingSession.create({
    data: {
      courseId,
      title,
      summary,
      startsAt,
      endsAt,
      timezone,
      trainerName: organizerName,
      teamsJoinUrl,
      teamsMeetingId,
      attendanceCode,
      status: 'SCHEDULED' satisfies TrainingSessionStatus,
      createdById: user.id,
    },
  })

  const course = await getCourseById(courseId)
  const courseHref = course ? `/courses/${encodeURIComponent(course.code)}#live-sessions` : '/courses'

  const assignments = await prisma.courseAssignment.findMany({
    where: {
      courseId,
      status: { in: ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'] },
    },
    select: { userId: true },
  })

  for (const assignment of assignments) {
    if (assignment.userId) {
      await createNotification({
        userId: assignment.userId,
        title: 'Live training scheduled',
        body: `${title} has been scheduled for ${startsAt.toLocaleString('en-GB')}. The Teams link is available on your dashboard feed.`,
        href: courseHref,
        tone: 'INFO',
        metadata: {
          type: 'live_training_scheduled',
          courseId,
          sessionId: session.id,
          teamsJoinUrl,
        },
        idempotencyKey: `live_session_${session.id}_${assignment.userId}`,
      })
    }
  }

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/notifications')
}

export async function attachSessionRecordingAction(sessionId: string, formData: FormData): Promise<void> {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const recordingUrl = (formData.get('recordingUrl') as string)?.trim() || null
  const recordingEmbedUrl = (formData.get('recordingEmbedUrl') as string)?.trim() || null
  const status = ((formData.get('status') as string)?.trim() || 'COMPLETED') as TrainingSessionStatus

  await prisma.trainingSession.update({
    where: { id: sessionId },
    data: {
      recordingUrl,
      recordingEmbedUrl,
      status,
    },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function registerForTrainingSessionAction(sessionId: string, courseId: string) {
  const user = await requireUser()
  const session = await getTrainingSessionById(sessionId)

  if (!session || session.courseId !== courseId) {
    return { success: false, message: 'Training session was not found.' }
  }

  if (session.status === 'CANCELLED') {
    return { success: false, message: 'This training session has been cancelled.' }
  }

  await prisma.trainingRegistration.upsert({
    where: {
      sessionId_userId: { sessionId, userId: user.id },
    },
    create: {
      sessionId,
      courseId,
      userId: user.id,
      status: 'REGISTERED',
    },
    update: {
      status: 'REGISTERED',
    },
  })

  await queueEmailNotification({
    recipientEmail: user.email,
    subject: `Training registration confirmed: ${session.title}`,
    body: `Hello ${user.name},\n\nYour registration for ${session.title} is confirmed.\nStart time: ${new Date(session.startsAt).toLocaleString('en-GB')}.\n${session.teamsJoinUrl ? `Join link: ${session.teamsJoinUrl}\n` : ''}\nPlease sign attendance from the LMS during the session.`,
    userId: user.id,
    metadata: { type: 'live_training_registration', sessionId, courseId },
  })

  await createNotification({
    userId: user.id,
    title: 'Live training registration confirmed',
    body: `${session.title} is now on your training feed${session.teamsJoinUrl ? ' with the Teams join link.' : '.'}`,
    href: `/courses/${encodeURIComponent((await getCourseById(courseId))?.code ?? courseId)}#live-sessions`,
    tone: 'SUCCESS',
    metadata: { type: 'live_training_registration', sessionId, courseId, teamsJoinUrl: session.teamsJoinUrl },
    idempotencyKey: `live_registration_${sessionId}_${user.id}`,
  })

  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/notifications')

  return { success: true, message: 'Registration confirmed. A notification has been queued.' }
}

export async function submitSessionAttendanceAction(sessionId: string, courseId: string, formData: FormData) {
  const user = await requireUser()
  const session = await getTrainingSessionById(sessionId)

  if (!session || session.courseId !== courseId) {
    return { success: false, message: 'Training session was not found.' }
  }

  const submittedCode = (formData.get('attendanceCode') as string)?.trim().toUpperCase()

  if (session.attendanceCode && submittedCode !== session.attendanceCode) {
    return { success: false, message: 'Attendance code is incorrect.' }
  }

  await prisma.trainingRegistration.upsert({
    where: {
      sessionId_userId: { sessionId, userId: user.id },
    },
    create: {
      sessionId,
      courseId,
      userId: user.id,
      status: 'ATTENDED',
    },
    update: {
      status: 'ATTENDED',
    },
  })

  await prisma.trainingAttendance.upsert({
    where: {
      sessionId_userId: { sessionId, userId: user.id },
    },
    create: {
      sessionId,
      courseId,
      userId: user.id,
      source: 'PORTAL',
    },
    update: {
      signedAt: new Date(),
    },
  })

  revalidatePath('/courses')

  return { success: true, message: 'Attendance recorded.' }
}

export async function submitTrainerEvaluationAction(sessionId: string, courseId: string, formData: FormData) {
  const user = await requireUser()
  const contentRating = parseRating(formData.get('contentRating'))
  const trainerRating = parseRating(formData.get('trainerRating'))
  const usefulnessRating = parseRating(formData.get('usefulnessRating'))
  const comments = (formData.get('comments') as string)?.trim() || null

  if (!contentRating || !trainerRating || !usefulnessRating) {
    return { success: false, message: 'Please complete all trainer evaluation ratings.' }
  }

  await prisma.trainerEvaluation.upsert({
    where: {
      sessionId_userId: { sessionId, userId: user.id },
    },
    create: {
      sessionId,
      courseId,
      userId: user.id,
      contentRating,
      trainerRating,
      usefulnessRating,
      comments,
    },
    update: {
      contentRating,
      trainerRating,
      usefulnessRating,
      comments,
      submittedAt: new Date(),
    },
  })

  revalidatePath('/courses')

  return { success: true, message: 'Trainer evaluation submitted.' }
}
