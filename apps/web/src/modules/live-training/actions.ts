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
import { getUserPasswordCredential } from '@/modules/auth/password'
import {
  existingUserPrivateTrainingInviteTemplate,
  newLearnerPrivateTrainingInviteTemplate,
  sessionStartedLiveInviteTemplate,
  publicSessionStartedBroadcastTemplate,
  publicSessionScheduledAnnouncementTemplate,
} from '@/lib/email-templates'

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
  const domain = (process.env.JITSI_DOMAIN || process.env.NEXT_PUBLIC_JITSI_DOMAIN || 'meet.jit.si').trim()
  const cleanTitle = title.replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-').slice(0, 30)
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase()
  return `https://${domain}/NAFDAC-QMS-${cleanTitle}-${randomSuffix}`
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
  const manualInviteEmailsRaw = (formData.get('manualInviteEmails') as string)?.trim() || ''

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
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'

  if (visibility === 'PRIVATE') {
    // ── PRIVATE SESSION: DIFFERENTIATED INVITES FOR ACTIVE VS FIRST-TIME USERS ─
    const usersToInvite: { id: string; email: string; name: string }[] = []

    // 1. Process selected staff from directory
    const invitedUserIds = invitedUserIdsRaw
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)

    if (invitedUserIds.length > 0) {
      const selectedUsers = await prisma.user.findMany({
        where: { id: { in: invitedUserIds } },
        select: { id: true, email: true, name: true },
      })
      usersToInvite.push(...selectedUsers)
    }

    // 2. Process manual email addresses (for new staff / staff yet to log in)
    if (manualInviteEmailsRaw) {
      const manualEmails = manualInviteEmailsRaw
        .split(/[\n,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e.includes('@'))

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
      // Upsert invitation record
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
          inviteCode,
          classroomUrl: `${appUrl}${classroomHref}`,
          trainerName: organizerName,
        })

        await queueEmailNotification({
          recipientEmail: invitedUser.email,
          subject: `Private Training Invitation: ${title}`,
          body: emailHtml,
          userId: invitedUser.id,
          metadata: { type: 'private_training_invitation_active', sessionId: session.id, inviteCode },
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
          inviteCode,
          loginUrl: `${appUrl}/login?email=${encodeURIComponent(invitedUser.email)}`,
          trainerName: organizerName,
        })

        await queueEmailNotification({
          recipientEmail: invitedUser.email,
          subject: `Welcome & Private Training Invitation: ${title}`,
          body: emailHtml,
          userId: invitedUser.id,
          metadata: { type: 'private_training_invitation_onboarding', sessionId: session.id, inviteCode },
        })
      }

      // In-app notification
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
  } else {
    // ── PUBLIC SESSION: NOTIFY ACTIVE OFFICERS VIA EMAIL & IN-APP ───────────
    const activeUsers = await prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, email: true, name: true },
      take: 200, // safe batch
    })

    const formattedStartsAt = startsAt && !isNaN(startsAt.getTime()) ? startsAt.toLocaleString('en-GB') : 'Upcoming'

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
    body: `Hello ${user.name},\n\nYour registration for "${session.title}" is confirmed.\nStart time: ${new Date(session.startsAt).toLocaleString('en-GB')}.\nClassroom: ${process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'}/dashboard/live/${sessionId}\nPlease sign attendance from the portal during the session.`,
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

  // Mark course assignment completed and issue certificate if eligible
  try {
    const now = new Date()
    await prisma.courseAssignment.upsert({
      where: { courseId_userId: { courseId, userId: user.id } },
      create: {
        courseId,
        userId: user.id,
        assignedById: session.createdById || user.id,
        status: 'COMPLETED',
        completedAt: now,
      },
      update: {
        status: 'COMPLETED',
        completedAt: now,
      },
    })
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
    jitsiUrl: session.joinUrl || session.teamsJoinUrl,
    notifiedCount,
    message: session.visibility === 'PRIVATE'
      ? `Meeting started! Dispatched live alerts to ${notifiedCount} invited attendees.`
      : `Public meeting started! Broadcast notifications dispatched to all ${notifiedCount} officers.`,
  }
}

