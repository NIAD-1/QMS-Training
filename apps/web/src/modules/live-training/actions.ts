'use server'

import { revalidatePath } from 'next/cache'

import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { requireRole, requireUser } from '@/modules/auth/authorization'
import { getCourseById } from '@/modules/courses/repository'
import { createNotification } from '@/modules/notifications/repository'

import { getTrainingSessionById, verifySessionAccess } from './repository'
import type { TrainingSessionStatus } from './types'
import type { CourseVisibility } from '@/modules/courses/types'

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

function generateInviteCode(prefix = 'NAF-LIVE'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `${prefix}-${code}`
}

function generateJitsiUrl(title: string): string {
  const cleanTitle = title.replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-').slice(0, 30)
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase()
  return `https://meet.jit.si/NAFDAC-QMS-${cleanTitle}-${randomSuffix}`
}

export async function createTrainingSessionAction(courseId: string, formData: FormData): Promise<void> {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const summary = (formData.get('summary') as string)?.trim() || null
  const startsAt = parseDateTime(formData.get('startsAt'))
  const endsAt = parseDateTime(formData.get('endsAt'))
  const timezone = (formData.get('timezone') as string)?.trim() || 'Africa/Lagos'
  const organizerName = (formData.get('organizerName') as string)?.trim() || null
  const rawJoinUrl = (formData.get('joinUrl') as string)?.trim() || (formData.get('teamsJoinUrl') as string)?.trim() || null
  const liveStreamUrl = (formData.get('liveStreamUrl') as string)?.trim() || null
  const teamsMeetingId = (formData.get('teamsMeetingId') as string)?.trim() || null
  const attendanceCode = (formData.get('attendanceCode') as string)?.trim().toUpperCase() || null
  const visibility = ((formData.get('visibility') as string)?.trim() || 'PUBLIC') as CourseVisibility
  const maxParticipantsRaw = (formData.get('maxParticipants') as string)?.trim()
  const maxParticipants = maxParticipantsRaw ? Number.parseInt(maxParticipantsRaw, 10) : null
  const invitedUserIdsRaw = (formData.get('invitedUserIds') as string)?.trim() || ''

  if (!title || !startsAt) {
    return
  }

  // If no joinUrl or liveStreamUrl is given, auto-generate a secure Jitsi Meet room
  const joinUrl = rawJoinUrl || (!liveStreamUrl ? generateJitsiUrl(title) : null)
  const inviteCode = visibility === 'PRIVATE' ? generateInviteCode('NAF-PRIV') : (attendanceCode || generateInviteCode('NAF-QMS'))

  const session = await prisma.trainingSession.create({
    data: {
      courseId,
      title,
      summary,
      startsAt,
      endsAt,
      timezone,
      trainerName: organizerName,
      joinUrl,
      teamsJoinUrl: joinUrl, // preserve backward compatibility
      teamsMeetingId,
      liveStreamUrl,
      attendanceCode: visibility === 'PUBLIC' ? attendanceCode : inviteCode,
      visibility,
      inviteCode,
      maxParticipants: maxParticipants && maxParticipants > 0 ? maxParticipants : null,
      status: 'SCHEDULED' satisfies TrainingSessionStatus,
      createdById: user.id,
    },
  })

  const course = await getCourseById(courseId)
  const classroomHref = `/dashboard/live/${session.id}`

  // Parse invited user IDs if private
  const invitedUserIds = invitedUserIdsRaw
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)

  if (visibility === 'PRIVATE') {
    // ── PRIVATE SESSION: ONLY NOTIFY & INVITE SPECIFIED USERS ──────────────────
    if (invitedUserIds.length > 0) {
      const invitedUsers = await prisma.user.findMany({
        where: { id: { in: invitedUserIds } },
        select: { id: true, email: true, name: true },
      })

      for (const invitedUser of invitedUsers) {
        // Create invitation record
        await prisma.trainingSessionInvitation.upsert({
          where: { sessionId_userId: { sessionId: session.id, userId: invitedUser.id } },
          create: {
            sessionId: session.id,
            userId: invitedUser.id,
            email: invitedUser.email,
            inviteCode,
            status: 'INVITED',
          },
          update: {
            inviteCode,
          },
        })

        // Queue targeted invitation email with private invite code
        await queueEmailNotification({
          recipientEmail: invitedUser.email,
          subject: `Private Training Invitation: ${title}`,
          body: `Hello ${invitedUser.name},\n\nYou have been privately invited to attend a specialized QMS training session:\n\nTitle: ${title}\nCourse: ${course?.title || 'QMS Training'}\nDate & Time: ${startsAt.toLocaleString('en-GB')} (${timezone})\n\n🔑 YOUR PRIVATE INVITE CODE: ${inviteCode}\n\nPlease use your private invite code to access the live session, sign your attendance, and unlock the private recording.\n\nClassroom Link: ${process.env.NEXT_PUBLIC_APP_URL || 'https://nafdac-qms-academy.vercel.app'}${classroomHref}`,
          userId: invitedUser.id,
          metadata: { type: 'private_training_invitation', sessionId: session.id, inviteCode },
        })

        // Create targeted in-app notification
        await createNotification({
          userId: invitedUser.id,
          title: 'Private Training Invitation',
          body: `You were privately invited to "${title}". Your access code is ${inviteCode}.`,
          href: classroomHref,
          tone: 'INFO',
          metadata: {
            type: 'private_training_invitation',
            courseId,
            sessionId: session.id,
            inviteCode,
          },
          idempotencyKey: `private_session_${session.id}_${invitedUser.id}`,
        })
      }
    }
  } else {
    // ── PUBLIC SESSION: NOTIFY ALL USERS ENROLLED IN THE COURSE ───────────────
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
          body: `${title} has been scheduled for ${startsAt.toLocaleString('en-GB')}. Join the virtual classroom on your dashboard.`,
          href: classroomHref,
          tone: 'INFO',
          metadata: {
            type: 'live_training_scheduled',
            courseId,
            sessionId: session.id,
            joinUrl,
          },
          idempotencyKey: `live_session_${session.id}_${assignment.userId}`,
        })
      }
    }
  }

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/live')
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
  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)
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

  // Capacity check
  if (session.maxParticipants && session.maxParticipants > 0) {
    const registrationCount = await prisma.trainingRegistration.count({
      where: { sessionId, status: { in: ['REGISTERED', 'ATTENDED'] } },
    })
    if (registrationCount >= session.maxParticipants) {
      return {
        success: false,
        message: `This live session has reached its full capacity (${session.maxParticipants} participants). The recording will be available after the broadcast.`,
      }
    }
  }

  // Access check for private sessions
  if (session.visibility === 'PRIVATE') {
    const access = await verifySessionAccess(sessionId, user.id)
    if (!access.hasAccess) {
      return { success: false, message: 'This is a private session. An invitation code is required.' }
    }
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
    body: `Hello ${user.name},\n\nYour registration for "${session.title}" is confirmed.\nStart time: ${new Date(session.startsAt).toLocaleString('en-GB')}.\nClassroom: ${process.env.NEXT_PUBLIC_APP_URL || 'https://nafdac-qms-academy.vercel.app'}/dashboard/live/${sessionId}\nPlease sign attendance from the portal during the session.`,
    userId: user.id,
    metadata: { type: 'live_training_registration', sessionId, courseId },
  })

  await createNotification({
    userId: user.id,
    title: 'Live training registration confirmed',
    body: `${session.title} is confirmed. Join the classroom on your dashboard feed.`,
    href: `/dashboard/live/${sessionId}`,
    tone: 'SUCCESS',
    metadata: { type: 'live_training_registration', sessionId, courseId },
    idempotencyKey: `live_registration_${sessionId}_${user.id}`,
  })

  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)
  revalidatePath('/notifications')

  return { success: true, message: 'Registration confirmed. You are ready to join.' }
}

export async function submitSessionAttendanceAction(sessionId: string, courseId: string, formData: FormData) {
  const user = await requireUser()
  const session = await getTrainingSessionById(sessionId)

  if (!session || session.courseId !== courseId) {
    return { success: false, message: 'Training session was not found.' }
  }

  const submittedCode = (formData.get('attendanceCode') as string)?.trim().toUpperCase()

  if (!submittedCode) {
    return { success: false, message: 'Please enter the attendance code provided by the trainer.' }
  }

  // Validate code:
  // 1. Matches session attendance code
  // 2. Matches session inviteCode (for private sessions)
  // 3. Matches user's specific invitation code
  let codeIsValid = false

  if (session.attendanceCode && submittedCode === session.attendanceCode.toUpperCase()) {
    codeIsValid = true
  }

  if (session.inviteCode && submittedCode === session.inviteCode.toUpperCase()) {
    codeIsValid = true
  }

  if (!codeIsValid) {
    const userInvitation = await prisma.trainingSessionInvitation.findFirst({
      where: { sessionId, userId: user.id, inviteCode: submittedCode },
    })
    if (userInvitation) {
      codeIsValid = true
    }
  }

  if (!codeIsValid) {
    return { success: false, message: 'Attendance code is incorrect. Please verify with your trainer.' }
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

  // Also update invitation status if exists
  await prisma.trainingSessionInvitation.updateMany({
    where: { sessionId, userId: user.id },
    data: { status: 'ATTENDED' },
  }).catch(() => null)

  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)

  return { success: true, message: 'Attendance successfully recorded and verified for ISO compliance.' }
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
  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)

  return { success: true, message: 'Trainer evaluation submitted. Thank you!' }
}

export async function postSessionCommentAction(sessionId: string, formData: FormData) {
  const user = await requireUser()
  const content = (formData.get('content') as string)?.trim()

  if (!content) {
    return { success: false, message: 'Comment content cannot be empty.' }
  }

  const comment = await prisma.trainingSessionComment.create({
    data: {
      sessionId,
      userId: user.id,
      authorName: user.name,
      authorRole: user.role,
      authorDept: user.department || null,
      content,
    },
  })

  revalidatePath(`/dashboard/live/${sessionId}`)

  return {
    success: true,
    comment: {
      id: comment.id,
      sessionId: comment.sessionId,
      userId: comment.userId,
      authorName: comment.authorName,
      authorRole: comment.authorRole,
      authorDept: comment.authorDept,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
    },
  }
}

export async function unlockPrivateSessionAction(sessionId: string, formData: FormData) {
  const user = await requireUser()
  const inviteCode = (formData.get('inviteCode') as string)?.trim().toUpperCase()

  if (!inviteCode) {
    return { success: false, message: 'Please enter your invite code.' }
  }

  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
  })

  if (!session) {
    return { success: false, message: 'Session not found.' }
  }

  // Check if session invite code matches
  const isMatch = session.inviteCode && session.inviteCode.toUpperCase() === inviteCode

  // Or check if user has a specific invitation with that code
  const userInv = await prisma.trainingSessionInvitation.findFirst({
    where: { sessionId, inviteCode },
  })

  if (!isMatch && !userInv) {
    return { success: false, message: 'Invalid invite code. Please check your invitation email.' }
  }

  // Ensure user has an invitation record
  await prisma.trainingSessionInvitation.upsert({
    where: { sessionId_userId: { sessionId, userId: user.id } },
    create: {
      sessionId,
      userId: user.id,
      email: user.email,
      inviteCode,
      status: 'INVITED',
    },
    update: {
      inviteCode,
    },
  })

  // Also auto-register the user
  await prisma.trainingRegistration.upsert({
    where: { sessionId_userId: { sessionId, userId: user.id } },
    create: {
      sessionId,
      courseId: session.courseId,
      userId: user.id,
      status: 'REGISTERED',
    },
    update: {},
  })

  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)

  return { success: true, message: 'Private session unlocked successfully.' }
}
