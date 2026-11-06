'use server'

import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'

import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { requireRole, requireUser } from '@/modules/auth/authorization'
import { getCourseById } from '@/modules/courses/repository'
import { createNotification } from '@/modules/notifications/repository'
import { logAuditAction } from '@/modules/audit/actions'
import { createJitsiRoomName, getJitsiConfiguration } from './jitsi'

import { getTrainingSessionById, verifySessionAccess } from './repository'
import type { TrainingSessionStatus } from './types'
import type { CourseVisibility } from '@/modules/courses/types'
import { getUserPasswordCredential } from '@/modules/auth/password'
import {
  existingUserPrivateTrainingInviteTemplate,
  newLearnerPrivateTrainingInviteTemplate,
  sessionStartedLiveInviteTemplate,
  publicSessionStartedBroadcastTemplate,
  publicSessionScheduledAnnouncementTemplate,
} from '@/lib/email-templates'

function parseDateTime(value: FormDataEntryValue | null, timeZone: string) {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return null

  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw)) {
    const parsed = new Date(raw)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!match) return null

  try {
    const parts = match.slice(1).map((part) => Number(part || 0))
    const [year, month, day, hour, minute, second] = parts
    const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, second)
    const calendarCheck = new Date(desiredAsUtc)
    if (calendarCheck.getUTCFullYear() !== year || calendarCheck.getUTCMonth() !== month - 1 || calendarCheck.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59) {
      return null
    }
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    })

    let instant = desiredAsUtc
    for (let attempt = 0; attempt < 4; attempt++) {
      const zonedParts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map((part) => [part.type, part.value]))
      const zonedAsUtc = Date.UTC(
        Number(zonedParts.year), Number(zonedParts.month) - 1, Number(zonedParts.day),
        Number(zonedParts.hour), Number(zonedParts.minute), Number(zonedParts.second),
      )
      const correction = desiredAsUtc - zonedAsUtc
      instant += correction
      if (correction === 0) return new Date(instant)
    }
  } catch {
    return null
  }
  return null
}

function parseRating(value: FormDataEntryValue | null) {
  const rating = Number.parseInt(typeof value === 'string' ? value : '', 10)
  if (Number.isNaN(rating)) return null
  return Math.min(5, Math.max(1, rating))
}

function generateInviteCode(prefix = 'NAF-LIVE'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const random = crypto.randomBytes(6)
  let code = ''
  for (const byte of random) {
    code += chars.charAt(byte % chars.length)
  }
  return `${prefix}-${code}`
}

function parseHttpsUrl(value: string, label: string, allowedHosts: string[]) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !allowedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) {
      return { url: null, error: `${label} must be a valid HTTPS URL from an approved provider.` }
    }
    return { url: url.toString(), error: null }
  } catch {
    return { url: null, error: `${label} must be a valid HTTPS URL.` }
  }
}

export async function createTrainingSessionAction(courseId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const summary = (formData.get('summary') as string)?.trim() || null
  const timezone = (formData.get('timezone') as string)?.trim() || 'Africa/Lagos'
  const startsAt = parseDateTime(formData.get('startsAt'), timezone)
  const endsAt = parseDateTime(formData.get('endsAt'), timezone)
  const organizerName = (formData.get('organizerName') as string)?.trim() || null
  const requestedProvider = (formData.get('deliveryMode') as string)?.trim().toUpperCase() || 'JITSI'
  const deliveryProvider = (requestedProvider === 'WEBRTC' ? 'JITSI' : requestedProvider) as 'JITSI' | 'TEAMS' | 'STREAM'
  const rawJoinUrl = (formData.get('joinUrl') as string)?.trim() || (formData.get('teamsJoinUrl') as string)?.trim() || null
  const liveStreamUrl = (formData.get('liveStreamUrl') as string)?.trim() || null
  const teamsMeetingId = (formData.get('teamsMeetingId') as string)?.trim() || null
  const attendanceCodeInput = (formData.get('attendanceCode') as string)?.trim().toUpperCase() || ''
  const visibility = ((formData.get('visibility') as string)?.trim() || 'PUBLIC') as CourseVisibility
  const maxParticipantsRaw = (formData.get('maxParticipants') as string)?.trim()
  const maxParticipants = maxParticipantsRaw ? Number(maxParticipantsRaw) : null
  const invitedUserIdsRaw = (formData.get('invitedUserIds') as string)?.trim() || ''
  const manualInviteEmailsRaw = (formData.get('manualInviteEmails') as string)?.trim() || ''

  if (!title || !startsAt || !endsAt) {
    return { success: false, message: 'A session title, start time, and expected end time are required.' }
  }

  if (!['JITSI', 'TEAMS', 'STREAM'].includes(deliveryProvider)) {
    return { success: false, message: 'Select a supported delivery platform.' }
  }
  if (maxParticipants !== null && (!Number.isSafeInteger(maxParticipants) || maxParticipants < 1 || maxParticipants > 10000)) {
    return { success: false, message: 'Participant limit must be a whole number between 1 and 10,000.' }
  }
  if (attendanceCodeInput && !/^[A-Z0-9-]{4,32}$/.test(attendanceCodeInput)) {
    return { success: false, message: 'Attendance code must be 4–32 letters, numbers, or hyphens.' }
  }
  if (visibility !== 'PUBLIC' && visibility !== 'PRIVATE') {
    return { success: false, message: 'Select a valid audience access policy.' }
  }
  if (endsAt && endsAt <= startsAt) {
    return { success: false, message: 'The expected end time must be after the start time.' }
  }
  if (startsAt <= new Date()) {
    return { success: false, message: 'The scheduled start time must be in the future.' }
  }

  const courseRecord = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true, createdById: true } })
  if (!courseRecord || (user.role !== 'ADMIN' && courseRecord.createdById !== user.id)) {
    return { success: false, message: 'You do not have permission to schedule sessions for this course.' }
  }

  const invitedUserIds = [...new Set(invitedUserIdsRaw.split(',').map((id) => id.trim()).filter(Boolean))]
  const manualEmails = [...new Set(manualInviteEmailsRaw.split(/[\n,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean))]
  if (invitedUserIds.length > 500 || manualEmails.length > 500) {
    return { success: false, message: 'A session can have at most 500 direct invitees.' }
  }
  if (manualEmails.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { success: false, message: 'One or more invitation email addresses are invalid.' }
  }
  if (visibility === 'PRIVATE' && invitedUserIds.length + manualEmails.length === 0) {
    return { success: false, message: 'Add at least one staff member or email address for a private session.' }
  }
  if (invitedUserIds.length > 0) {
    const selectedUsers = await prisma.user.findMany({ where: { id: { in: invitedUserIds }, status: 'ACTIVE' }, select: { id: true } })
    if (selectedUsers.length !== invitedUserIds.length) {
      return { success: false, message: 'One or more selected staff accounts are unavailable. Refresh the directory and try again.' }
    }
  }

  let jitsi: ReturnType<typeof getJitsiConfiguration> | null = null
  if (deliveryProvider === 'JITSI') {
    try {
      jitsi = getJitsiConfiguration()
    } catch (error) {
      return { success: false, message: error instanceof Error ? error.message : 'Jitsi configuration is invalid.' }
    }
    if (visibility === 'PRIVATE' && !jitsi.tokenAuthenticationEnabled) {
      return { success: false, message: 'Private Jitsi sessions require JWT authentication. Configure the Jitsi JWT settings before scheduling.' }
    }
  }

  let joinUrl: string | null = null
  let safeStreamUrl: string | null = null
  let safeTeamsUrl: string | null = null
  if (deliveryProvider === 'JITSI') {
    joinUrl = `https://${jitsi!.domain}/${createJitsiRoomName()}`
  } else if (deliveryProvider === 'TEAMS') {
    const validated = parseHttpsUrl(rawJoinUrl || '', 'Teams meeting URL', ['teams.microsoft.com', 'teams.live.com'])
    if (validated.error || !validated.url) return { success: false, message: validated.error }
    safeTeamsUrl = validated.url
    joinUrl = validated.url
  } else {
    const validated = parseHttpsUrl(liveStreamUrl || '', 'Live stream URL', ['youtube.com', 'youtu.be', 'vimeo.com', 'sharepoint.com', '1drv.ms', 'microsoftstream.com'])
    if (validated.error || !validated.url) return { success: false, message: validated.error }
    safeStreamUrl = validated.url
  }

  const attendanceCode = attendanceCodeInput || generateInviteCode('NAF-ATT')

  const session = await prisma.trainingSession.create({
    data: {
      courseId,
      title,
      summary,
      startsAt,
      endsAt,
      timezone,
      deliveryProvider,
      trainerName: organizerName,
      joinUrl,
      teamsJoinUrl: safeTeamsUrl,
      teamsMeetingId,
      liveStreamUrl: safeStreamUrl,
      attendanceCode,
      visibility,
      inviteCode: null,
      maxParticipants,
      status: 'SCHEDULED' satisfies TrainingSessionStatus,
      createdById: user.id,
    },
  })

  const course = await getCourseById(courseId)
  const classroomHref = `/dashboard/live/${session.id}`
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'

  if (visibility === 'PRIVATE') {
    // ── PRIVATE SESSION: DIFFERENTIATED INVITES FOR ACTIVE VS FIRST-TIME USERS ─
    const usersToInvite: { id: string; email: string; name: string }[] = []

    // 1. Process selected staff from directory
    if (invitedUserIds.length > 0) {
      const selectedUsers = await prisma.user.findMany({
        where: { id: { in: invitedUserIds } },
        select: { id: true, email: true, name: true },
      })
      usersToInvite.push(...selectedUsers)
    }

    // 2. Process manual email addresses (for new staff / staff yet to log in)
    if (manualInviteEmailsRaw) {
      for (const email of manualEmails) {
        if (usersToInvite.some((u) => u.email.toLowerCase() === email)) continue

        let userRecord = await prisma.user.findUnique({
          where: { email },
          select: { id: true, email: true, name: true },
        })

        if (!userRecord) {
          const emailParts = email.split('@')[0]
          const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
          userRecord = await prisma.user.create({
            data: {
              email,
              name: displayName,
              role: 'LEARNER',
              status: 'ACTIVE',
            },
            select: { id: true, email: true, name: true },
          })
        }

        usersToInvite.push(userRecord)
      }
    }

    // 3. Dispatch targeted invites based on whether user has logged in / has credentials
    for (const invitedUser of usersToInvite) {
      const personalInviteCode = generateInviteCode('NAF-PRIV')
      // Upsert invitation record
      await prisma.trainingSessionInvitation.upsert({
        where: { sessionId_userId: { sessionId: session.id, userId: invitedUser.id } },
        create: {
          sessionId: session.id,
          userId: invitedUser.id,
          email: invitedUser.email,
          inviteCode: personalInviteCode,
          status: 'INVITED',
        },
        update: {
          inviteCode: personalInviteCode,
        },
      })

      // Check whether this user has a saved password credential
      const credential = await getUserPasswordCredential(invitedUser.email)
      const hasLoggedInBefore = Boolean(credential)

      if (hasLoggedInBefore) {
        // ── EMAIL TYPE A: FOR ACTIVE / CURRENT USERS ──
        const emailHtml = existingUserPrivateTrainingInviteTemplate({
          userName: invitedUser.name,
          sessionTitle: title,
          courseTitle: course?.title || 'QMS Training',
          startsAt,
          timezone,
          inviteCode: personalInviteCode,
          classroomUrl: `${appUrl}${classroomHref}`,
          trainerName: organizerName,
        })

        await queueEmailNotification({
          recipientEmail: invitedUser.email,
          subject: `Private Training Invitation: ${title}`,
          body: emailHtml,
          userId: invitedUser.id,
          metadata: { type: 'private_training_invitation_active', sessionId: session.id, inviteCode: personalInviteCode },
        })
      } else {
        // ── EMAIL TYPE B: FOR PEOPLE YET TO LOG IN / FIRST-TIME ONBOARDING ──
        const emailHtml = newLearnerPrivateTrainingInviteTemplate({
          userName: invitedUser.name,
          userEmail: invitedUser.email,
          sessionTitle: title,
          courseTitle: course?.title || 'QMS Training',
          startsAt,
          timezone,
          inviteCode: personalInviteCode,
          loginUrl: `${appUrl}/login?email=${encodeURIComponent(invitedUser.email)}`,
          trainerName: organizerName,
        })

        await queueEmailNotification({
          recipientEmail: invitedUser.email,
          subject: `Welcome & Private Training Invitation: ${title}`,
          body: emailHtml,
          userId: invitedUser.id,
          metadata: { type: 'private_training_invitation_onboarding', sessionId: session.id, inviteCode: personalInviteCode },
        })
      }

      // In-app notification
      await createNotification({
        userId: invitedUser.id,
        title: 'Private Training Invitation',
        body: `You were privately invited to "${title}". Your access code is ${personalInviteCode}.`,
        href: classroomHref,
        tone: 'INFO',
        metadata: {
          type: 'private_training_invitation',
          courseId,
          sessionId: session.id,
          inviteCode: personalInviteCode,
        },
        idempotencyKey: `private_session_${session.id}_${invitedUser.id}`,
      })
    }
  } else {
    // ── PUBLIC SESSION: NOTIFY ACTIVE OFFICERS VIA EMAIL & IN-APP ───────────
    const activeUsers = await prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, email: true, name: true },
      take: 200, // safe batch
    })

    const formattedStartsAt = startsAt && !isNaN(startsAt.getTime())
      ? startsAt.toLocaleString('en-GB', { timeZone: timezone })
      : 'Upcoming'

    // Process in batches of 20 to prevent serverless function timeouts
    const BATCH_SIZE = 20
    for (let i = 0; i < activeUsers.length; i += BATCH_SIZE) {
      const chunk = activeUsers.slice(i, i + BATCH_SIZE)
      await Promise.all(
        chunk.map(async (activeUser) => {
          try {
            // In-app notification
            await createNotification({
              userId: activeUser.id,
              title: 'New Live Training Scheduled',
              body: `${title} has been scheduled for ${formattedStartsAt}. Join via your training dashboard.`,
              href: classroomHref,
              tone: 'INFO',
              metadata: {
                type: 'live_training_scheduled',
                courseId,
                sessionId: session.id,
                joinUrl,
              },
              idempotencyKey: `live_session_public_${session.id}_${activeUser.id}`,
            })

            // Email announcement
            const emailHtml = publicSessionScheduledAnnouncementTemplate({
              userName: activeUser.name,
              sessionTitle: title,
              courseTitle: course?.title || 'QMS Training',
              startsAt,
              timezone,
              classroomUrl: `${appUrl}${classroomHref}`,
              trainerName: organizerName,
            })

            await queueEmailNotification({
              recipientEmail: activeUser.email,
              subject: `Live QMS Training Announcement: ${title}`,
              body: emailHtml,
              userId: activeUser.id,
              metadata: { type: 'public_live_training_scheduled', sessionId: session.id },
            })
          } catch (err) {
            console.error(`[createTrainingSessionAction] Failed notifying user ${activeUser.id}:`, err)
          }
        })
      )
    }
  }

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/live')
  revalidatePath('/notifications')
  return { success: true, sessionId: session.id }
}

export async function attachSessionRecordingAction(sessionId: string, formData: FormData): Promise<void> {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const recordingUrl = (formData.get('recordingUrl') as string)?.trim() || null
  const recordingEmbedUrl = (formData.get('recordingEmbedUrl') as string)?.trim() || null
  for (const value of [recordingUrl, recordingEmbedUrl]) {
    if (!value) continue
    try {
      if (new URL(value).protocol !== 'https:') throw new Error('Recording links must use HTTPS.')
    } catch {
      throw new Error('Recording links must be valid HTTPS URLs.')
    }
  }

  const previous = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    select: { recordingUrl: true, title: true, course: { select: { code: true } } },
  })
  if (!previous) throw new Error('Live session not found.')

  await prisma.trainingSession.update({
    where: { id: sessionId },
    data: {
      recordingUrl,
      recordingEmbedUrl,
    },
  })

  if (recordingUrl && recordingUrl !== previous.recordingUrl) {
    const attendees = await prisma.trainingRegistration.findMany({
      where: { sessionId, status: { in: ['REGISTERED', 'ATTENDED'] } },
      select: { userId: true },
    })
    await Promise.all(attendees.map((attendee) => createNotification({
      userId: attendee.userId,
      title: 'Live training replay available',
      body: `The recording for "${previous.title}" is now available in the course session page.`,
      href: `/dashboard/live/${sessionId}`,
      tone: 'INFO',
      metadata: { type: 'live_session_replay', sessionId },
      idempotencyKey: `live_replay_${sessionId}_${crypto.createHash('sha256').update(recordingUrl).digest('hex')}_${attendee.userId}`,
    })))
  }

  await logAuditAction({
    action: 'LIVE_SESSION_RECORDING_ATTACHED',
    entityType: 'TRAINING_SESSION',
    entityId: sessionId,
    actorUserId: user.id,
    metadata: { recordingAttached: Boolean(recordingUrl) },
  }).catch(() => null)

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)
  if (previous.course?.code) revalidatePath(`/admin/courses/${previous.course.code}`)
}

export async function completeTrainingSessionAction(sessionId: string) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  const session = await prisma.trainingSession.findUnique({ where: { id: sessionId }, select: { course: { select: { code: true } } } })
  const result = await prisma.trainingSession.updateMany({
    where: { id: sessionId, status: 'LIVE' },
    data: { status: 'COMPLETED', completedAt: new Date() },
  })

  if (result.count === 0) {
    const session = await prisma.trainingSession.findUnique({ where: { id: sessionId }, select: { status: true } })
    return { success: false, message: session ? `This session is ${session.status.toLowerCase()} and cannot be completed.` : 'Live session not found.' }
  }

  await logAuditAction({
    action: 'LIVE_SESSION_COMPLETED',
    entityType: 'TRAINING_SESSION',
    entityId: sessionId,
    actorUserId: user.id,
    metadata: {},
  }).catch(() => null)

  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)
  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  if (session?.course.code) revalidatePath(`/admin/courses/${session.course.code}`)
  return { success: true, message: 'Session marked complete.' }
}

export async function cancelTrainingSessionAction(sessionId: string) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    include: {
      course: { select: { code: true } },
      registrations: { where: { status: { in: ['REGISTERED', 'ATTENDED'] } }, select: { userId: true } },
      invitations: { select: { userId: true } },
    },
  })
  if (!session) return { success: false, message: 'Live session not found.' }
  if (session.status !== 'SCHEDULED') {
    return { success: false, message: `A ${session.status.toLowerCase()} session cannot be cancelled.` }
  }

  const result = await prisma.trainingSession.updateMany({
    where: { id: sessionId, status: 'SCHEDULED' },
    data: { status: 'CANCELLED' },
  })
  if (result.count === 0) return { success: false, message: 'Another organizer changed this session. Refresh and try again.' }

  const userIds = new Set([
    ...session.registrations.map((registration) => registration.userId),
    ...session.invitations.map((invitation) => invitation.userId),
  ])
  await Promise.all([...userIds].map((userId) => createNotification({
    userId,
    title: 'Live training session cancelled',
    body: `"${session.title}" has been cancelled by the training organizer.`,
    href: `/dashboard/live/${sessionId}`,
    tone: 'WARNING',
    metadata: { type: 'live_session_cancelled', sessionId },
    idempotencyKey: `live_session_cancelled_${sessionId}_${userId}`,
  })))

  await logAuditAction({
    action: 'LIVE_SESSION_CANCELLED',
    entityType: 'TRAINING_SESSION',
    entityId: sessionId,
    actorUserId: user.id,
    metadata: {},
  }).catch(() => null)

  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)
  if (session.course?.code) revalidatePath(`/admin/courses/${session.course.code}`)
  return { success: true, message: 'Session cancelled and attendees notified.' }
}

export async function registerForTrainingSessionAction(sessionId: string, courseId: string) {
  const user = await requireUser()
  const session = await getTrainingSessionById(sessionId)

  if (!session || session.courseId !== courseId) {
    return { success: false, message: 'Training session was not found.' }
  }

  if (session.status !== 'SCHEDULED' && session.status !== 'LIVE') {
    return { success: false, message: 'Registration is closed for this session.' }
  }

  const access = await verifySessionAccess(sessionId, user.id)
  if (!access.hasAccess) {
    return { success: false, message: access.reason || 'You do not have access to this session.' }
  }

  const existingRegistration = await prisma.trainingRegistration.findUnique({
    where: { sessionId_userId: { sessionId, userId: user.id } },
    select: { status: true },
  })
  if (existingRegistration?.status === 'ATTENDED') {
    return { success: true, message: 'Your attendance is already recorded for this session.' }
  }

  // Capacity check
  if (!existingRegistration && session.maxParticipants && session.maxParticipants > 0) {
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
    body: `Hello ${user.name},\n\nYour registration for "${session.title}" is confirmed.\nStart time: ${new Date(session.startsAt).toLocaleString('en-GB', { timeZone: session.timezone || 'Africa/Lagos' })}.\nClassroom: ${process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'}/dashboard/live/${sessionId}\nPlease sign attendance from the portal during the session.`,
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

  if (session.status !== 'LIVE' && session.status !== 'COMPLETED') {
    return { success: false, message: 'Attendance can only be recorded for a live or completed session.' }
  }

  const access = await verifySessionAccess(sessionId, user.id)
  if (!access.hasAccess) {
    return { success: false, message: access.reason || 'You are not invited to this session.' }
  }

  const submittedCode = (formData.get('attendanceCode') as string)?.trim().toUpperCase()

  if (!submittedCode) {
    return { success: false, message: 'Please enter the attendance code provided by the trainer.' }
  }

  if (!session.attendanceCode || submittedCode !== session.attendanceCode.toUpperCase()) {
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

  // Attendance is evidence for this session, not proof that the full course is complete.
  // Let the course completion rules decide whether an assignment or certificate is earned.
  try {
    const { checkAndUpdateCourseCompletion } = await import('@/modules/learning/actions')
    await checkAndUpdateCourseCompletion(user.id, courseId)
  } catch (compErr) {
    console.warn('Non-critical: course completion check on attendance:', compErr)
  }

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
  const isLegacySessionCode = session.inviteCode && session.inviteCode.toUpperCase() === inviteCode

  // Invitation codes are tied to the recipient account.
  const userInv = await prisma.trainingSessionInvitation.findFirst({
    where: { sessionId, userId: user.id, inviteCode },
  })

  if (!isLegacySessionCode && !userInv) {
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

export async function requestSessionAccessAction(sessionId: string) {
  const user = await requireUser()
  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    include: { course: { select: { id: true, code: true, title: true, createdById: true } } },
  })

  if (!session) {
    return { success: false, message: 'Session not found.' }
  }

  await prisma.trainingRegistration.upsert({
    where: {
      sessionId_userId: { sessionId, userId: user.id },
    },
    create: {
      sessionId,
      courseId: session.courseId,
      userId: user.id,
      status: 'REQUESTED',
    },
    update: {
      status: 'REQUESTED',
    },
  })

  const recipientId = session.createdById || session.course?.createdById
  if (recipientId && recipientId !== user.id) {
    await createNotification({
      userId: recipientId,
      title: 'Session Access Request',
      body: `${user.name} (${user.department || user.email}) has requested access to "${session.title}".`,
      href: `/admin/courses/${session.course.code}`,
      tone: 'INFO',
      metadata: {
        type: 'live_access_request',
        sessionId: session.id,
        courseId: session.courseId,
        userId: user.id,
      },
      idempotencyKey: `access_req_${session.id}_${user.id}_${Date.now()}`,
    })
  }

  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${sessionId}`)
  if (session.course?.code) {
    revalidatePath(`/admin/courses/${session.course.code}`)
  }

  return { success: true, message: 'Access request submitted to course coordinator. You will be notified once approved.' }
}

export async function approveSessionAccessAction(registrationId: string) {
  const reviewer = await requireRole(['ADMIN', 'SUPERVISOR'])

  const registration = await prisma.trainingRegistration.findUnique({
    where: { id: registrationId },
    include: {
      session: { select: { id: true, title: true, inviteCode: true, courseId: true, course: { select: { code: true } } } },
      user: { select: { id: true, name: true, email: true } },
    },
  })

  if (!registration || !registration.session) {
    return { success: false, message: 'Registration request not found.' }
  }

  await prisma.trainingRegistration.update({
    where: { id: registrationId },
    data: { status: 'REGISTERED' },
  })

  const inviteCode = registration.session.inviteCode || generateInviteCode('NAF-PRIV')
  await prisma.trainingSessionInvitation.upsert({
    where: {
      sessionId_userId: {
        sessionId: registration.session.id,
        userId: registration.user.id,
      },
    },
    create: {
      sessionId: registration.session.id,
      userId: registration.user.id,
      email: registration.user.email,
      inviteCode,
      status: 'INVITED',
    },
    update: {
      status: 'INVITED',
      inviteCode,
    },
  })

  await createNotification({
    userId: registration.user.id,
    title: 'Access Request Approved',
    body: `Your access request for "${registration.session.title}" has been approved. You may now join the live classroom.`,
    href: `/dashboard/live/${registration.session.id}`,
    tone: 'SUCCESS',
    metadata: {
      type: 'live_access_approved',
      sessionId: registration.session.id,
      approvedBy: reviewer.id,
    },
  })

  await queueEmailNotification({
    recipientEmail: registration.user.email,
    subject: `Live Session Access Approved: ${registration.session.title}`,
    body: `Hello ${registration.user.name},\n\nYour request to join the live session "${registration.session.title}" has been approved.\n\nYou can now enter the live classroom:\n${process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'}/dashboard/live/${registration.session.id}`,
    userId: registration.user.id,
    metadata: { type: 'live_access_approved', sessionId: registration.session.id },
  })

  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${registration.session.id}`)
  if (registration.session.course?.code) {
    revalidatePath(`/admin/courses/${registration.session.course.code}`)
  }

  return { success: true, message: `Access approved for ${registration.user.name}.` }
}

export async function rejectSessionAccessAction(registrationId: string) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const registration = await prisma.trainingRegistration.findUnique({
    where: { id: registrationId },
    include: {
      session: { select: { course: { select: { code: true } } } },
    },
  })

  if (!registration) {
    return { success: false, message: 'Registration request not found.' }
  }

  await prisma.trainingRegistration.update({
    where: { id: registrationId },
    data: { status: 'REJECTED' },
  })

  revalidatePath('/dashboard/live')
  if (registration.session?.course?.code) {
    revalidatePath(`/admin/courses/${registration.session.course.code}`)
  }

  return { success: true, message: 'Request declined.' }
}

export async function startLiveSessionAndNotifyAction(sessionId: string) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    include: {
      course: { select: { id: true, code: true, title: true } },
      invitations: {
        include: { user: { select: { id: true, email: true, name: true } } },
      },
      registrations: {
        where: { status: { in: ['REGISTERED', 'APPROVED'] } },
        include: { user: { select: { id: true, email: true, name: true } } },
      },
    },
  })

  if (!session) {
    return { success: false, message: 'Live session not found.' }
  }

  if (session.status === 'LIVE') {
    return {
      success: true,
      classroomUrl: `/dashboard/live/${session.id}`,
      notifiedCount: 0,
      message: 'This session is already live. No duplicate notifications were sent.',
    }
  }
  if (session.status !== 'SCHEDULED') {
    return { success: false, message: `A ${session.status.toLowerCase()} session cannot be started.` }
  }

  const transition = await prisma.trainingSession.updateMany({
    where: { id: session.id, status: 'SCHEDULED' },
    data: { status: 'LIVE', startedAt: new Date() },
  })
  if (transition.count === 0) {
    return { success: false, message: 'Another organizer changed this session. Refresh the page and try again.' }
  }

  await logAuditAction({
    action: 'LIVE_SESSION_STARTED',
    entityType: 'TRAINING_SESSION',
    entityId: session.id,
    actorUserId: user.id,
    metadata: { deliveryProvider: session.deliveryProvider },
  }).catch(() => null)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'
  const classroomHref = `/dashboard/live/${session.id}`
  const classroomUrl = `${appUrl}${classroomHref}`
  const trainerName = session.trainerName || user.name || 'QMS Lead Trainer'

  let notifiedCount = 0

  if (session.visibility === 'PRIVATE') {
    // ── PRIVATE SESSION: PING ALL INVITED & REGISTERED PARTICIPANTS ──
    const targetUsersMap = new Map<string, { id: string; email: string; name: string }>()

    for (const inv of session.invitations) {
      if (inv.user) {
        targetUsersMap.set(inv.user.id, inv.user)
      }
    }
    for (const reg of session.registrations) {
      if (reg.user) {
        targetUsersMap.set(reg.user.id, reg.user)
      }
    }

    for (const targetUser of targetUsersMap.values()) {
      // Send urgent email ping
      const emailHtml = sessionStartedLiveInviteTemplate({
        userName: targetUser.name,
        sessionTitle: session.title,
        courseTitle: session.course?.title || 'QMS Training',
        classroomUrl,
        trainerName,
      })

      await queueEmailNotification({
        recipientEmail: targetUser.email,
        subject: `Live Session Commenced: ${session.title}`,
        body: emailHtml,
        userId: targetUser.id,
        metadata: { type: 'live_meeting_started_private', sessionId: session.id },
      })

      // In-app alert
      await createNotification({
        userId: targetUser.id,
        title: 'Live Session in Progress',
        body: `The meeting for "${session.title}" has started. Click here to enter now.`,
        href: classroomHref,
        tone: 'WARNING',
        metadata: { type: 'live_session_started', sessionId: session.id },
        idempotencyKey: `meeting_started_${session.id}_${targetUser.id}`,
      })

      notifiedCount++
    }
  } else {
    // Public session: broadcast to all active learners & staff
    const activeUsers = await prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, email: true, name: true },
      take: 300,
    })

    const CHUNK_SIZE = 20
    for (let i = 0; i < activeUsers.length; i += CHUNK_SIZE) {
      const chunk = activeUsers.slice(i, i + CHUNK_SIZE)
      await Promise.all(
        chunk.map(async (activeUser) => {
          try {
            const emailHtml = publicSessionStartedBroadcastTemplate({
              userName: activeUser.name,
              sessionTitle: session.title,
              courseTitle: session.course?.title || 'QMS Training',
              classroomUrl,
              trainerName,
            })

            await queueEmailNotification({
              recipientEmail: activeUser.email,
              subject: `Live Session In Progress: ${session.title}`,
              body: emailHtml,
              userId: activeUser.id,
              metadata: { type: 'live_meeting_started_public', sessionId: session.id },
            })

            await createNotification({
              userId: activeUser.id,
              title: 'Live Training Session in Progress',
              body: `"${session.title}" is in progress. Click here to join the classroom.`,
              href: classroomHref,
              tone: 'INFO',
              metadata: { type: 'public_live_session_started', sessionId: session.id },
              idempotencyKey: `meeting_started_pub_${session.id}_${activeUser.id}`,
            })
          } catch (pingErr) {
            console.warn(`[startLiveSessionAndNotifyAction] Failed to notify ${activeUser.id}:`, pingErr)
          }
        })
      )
      notifiedCount += chunk.length
    }
  }

  revalidatePath('/dashboard/live')
  revalidatePath(`/dashboard/live/${session.id}`)
  if (session.course?.code) {
    revalidatePath(`/admin/courses/${session.course.code}`)
  }

  return {
    success: true,
    classroomUrl: classroomHref,
    notifiedCount,
    message: session.visibility === 'PRIVATE'
      ? `Session is live. Dispatched alerts to ${notifiedCount} invited attendees.`
      : `Session is live. Dispatched alerts to ${notifiedCount} officers.`,
  }
}

