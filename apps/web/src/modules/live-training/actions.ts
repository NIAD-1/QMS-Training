'use server'

import { revalidatePath } from 'next/cache'

import { adminDb } from '@/lib/firebase-admin'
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
  return parsed.toISOString()
}

function parseRating(value: FormDataEntryValue | null) {
  const rating = Number.parseInt(typeof value === 'string' ? value : '', 10)
  if (Number.isNaN(rating)) return null
  return Math.min(5, Math.max(1, rating))
}

async function queueEmailNotification(
  userId: string,
  recipientEmail: string,
  subject: string,
  body: string,
  metadata: Record<string, unknown>,
  notificationId?: string,
) {
  const now = new Date().toISOString()
  const payload = {
    userId,
    recipientEmail,
    subject,
    body,
    status: 'QUEUED',
    metadata,
    createdAt: now,
    updatedAt: now,
  }

  if (notificationId) {
    await adminDb.collection('email_notifications').doc(notificationId).set(payload, { merge: true })
    return
  }

  await adminDb.collection('email_notifications').add(payload)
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

  const now = new Date().toISOString()

  const sessionRef = await adminDb.collection('training_sessions').add({
    courseId,
    title,
    summary,
    startsAt,
    endsAt,
    timezone,
    organizerName,
    teamsJoinUrl,
    teamsMeetingId,
    attendanceCode,
    status: 'SCHEDULED' satisfies TrainingSessionStatus,
    recordingUrl: null,
    recordingEmbedUrl: null,
    createdById: user.id,
    createdAt: now,
    updatedAt: now,
  })

  const course = await getCourseById(courseId)
  const courseHref = course ? `/courses/${encodeURIComponent(course.code)}#live-sessions` : '/courses'
  const assignmentsSnapshot = await adminDb
    .collection('assignments')
    .where('courseId', '==', courseId)
    .where('status', 'in', ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'])
    .get()

  for (const assignment of assignmentsSnapshot.docs) {
    const assignedUserId = assignment.data().userId as string | undefined

    if (assignedUserId) {
      await createNotification({
        userId: assignedUserId,
        title: 'Live training scheduled',
        body: `${title} has been scheduled for ${new Date(startsAt).toLocaleString('en-GB')}. The Teams link is available on your dashboard feed.`,
        href: courseHref,
        tone: 'INFO',
        metadata: {
          type: 'live_training_scheduled',
          courseId,
          sessionId: sessionRef.id,
          teamsJoinUrl,
        },
        idempotencyKey: `live_session_${sessionRef.id}_${assignedUserId}`,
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
  const session = await getTrainingSessionById(sessionId)

  await adminDb.collection('training_sessions').doc(sessionId).update({
    recordingUrl,
    recordingEmbedUrl,
    status,
    updatedAt: new Date().toISOString(),
  })

  if (session && (recordingUrl || recordingEmbedUrl)) {
    await adminDb.collection('email_broadcast_jobs').doc(`recording_${sessionId}`).set({
      type: 'live_training_recording',
      audience: 'REGISTERED_USERS',
      sessionId,
      courseId: session.courseId,
      subject: `Recording available: ${session.title}`,
      bodyTemplate: `The recording for ${session.title} is now available in the LMS.`,
      recordingUrl,
      recordingEmbedUrl,
      status: 'QUEUED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { merge: true })
  }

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

  const now = new Date().toISOString()

  await adminDb.collection('training_registrations').doc(`${sessionId}_${user.id}`).set({
    sessionId,
    courseId,
    userId: user.id,
    status: 'REGISTERED',
    registeredAt: now,
    updatedAt: now,
  }, { merge: true })

  await queueEmailNotification(
    user.id,
    user.email,
    `Training registration confirmed: ${session.title}`,
    `Hello ${user.name},\n\nYour registration for ${session.title} is confirmed.\nStart time: ${new Date(session.startsAt).toLocaleString('en-GB')}.\n${session.teamsJoinUrl ? `Join link: ${session.teamsJoinUrl}\n` : ''}\nPlease sign attendance from the LMS during the session.`,
    { type: 'live_training_registration', sessionId, courseId },
  )

  await createNotification({
    userId: user.id,
    title: 'Live training registration confirmed',
    body: `${session.title} is now on your training feed${session.teamsJoinUrl ? ' with the Teams join link.' : '.'}`,
    href: `/courses/${encodeURIComponent((await getCourseById(courseId))?.code ?? courseId)}#live-sessions`,
    tone: 'SUCCESS',
    metadata: { type: 'live_training_registration', sessionId, courseId, teamsJoinUrl: session.teamsJoinUrl },
    idempotencyKey: `live_registration_${sessionId}_${user.id}`,
  })

  revalidatePath(`/courses`)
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

  const now = new Date().toISOString()

  await adminDb.collection('training_registrations').doc(`${sessionId}_${user.id}`).set({
    sessionId,
    courseId,
    userId: user.id,
    status: 'ATTENDED',
    registeredAt: now,
    updatedAt: now,
  }, { merge: true })

  await adminDb.collection('training_attendance').doc(`${sessionId}_${user.id}`).set({
    sessionId,
    courseId,
    userId: user.id,
    name: user.name,
    email: user.email,
    department: user.department,
    signedAt: now,
    source: 'PORTAL',
  })

  revalidatePath(`/courses`)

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

  const now = new Date().toISOString()

  await adminDb.collection('trainer_evaluations').doc(`${sessionId}_${user.id}`).set({
    sessionId,
    courseId,
    userId: user.id,
    contentRating,
    trainerRating,
    usefulnessRating,
    comments,
    submittedAt: now,
  })

  revalidatePath(`/courses`)

  return { success: true, message: 'Trainer evaluation submitted.' }
}
