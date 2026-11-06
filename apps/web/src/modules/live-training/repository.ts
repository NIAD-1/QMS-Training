import { prisma } from '@/lib/prisma'
import type {
  TrainingSession as PrismaTrainingSession,
  TrainingRegistration as PrismaTrainingRegistration,
  TrainingAttendance as PrismaTrainingAttendance,
  TrainerEvaluation as PrismaTrainerEvaluation,
  TrainingSessionComment as PrismaTrainingSessionComment,
  TrainingSessionInvitation as PrismaTrainingSessionInvitation,
  User as PrismaUser,
} from '@prisma/client'
import type {
  AttendanceRecord,
  TrainerEvaluation,
  TrainingRegistration,
  TrainingSession,
  TrainingSessionComment,
  TrainingSessionDetail,
  TrainingSessionInvitation,
  TrainingSessionView,
  TrainingSessionStatus,
  ScheduledSessionWithAccess,
  SessionAccessRequest,
} from './types'

function safeIsoDate(val: any, fallback = new Date().toISOString()): string {
  if (!val) return fallback
  try {
    const d = new Date(val)
    if (!isNaN(d.getTime())) return d.toISOString()
  } catch {
    // fallback
  }
  return fallback
}

function mapSession(s: any): TrainingSession {
  return {
    id: s.id,
    courseId: s.courseId,
    title: s.title || 'Live Training Session',
    summary: s.summary || null,
    startsAt: safeIsoDate(s.startsAt),
    endsAt: s.endsAt ? safeIsoDate(s.endsAt) : null,
    timezone: s.timezone || 'Africa/Lagos',
    deliveryProvider: s.deliveryProvider || (s.teamsJoinUrl?.includes('teams.microsoft.com') ? 'TEAMS' : s.liveStreamUrl ? 'STREAM' : 'JITSI'),
    organizerName: s.trainerName || null,
    teamsJoinUrl: s.deliveryProvider === 'JITSI' ? null : s.teamsJoinUrl || null,
    teamsMeetingId: s.teamsMeetingId || null,
    // Jitsi rooms are joined through the Academy embed. Keep the raw room URL
    // on the server so it is not serialized into course/session page props.
    joinUrl: s.deliveryProvider === 'JITSI' ? null : s.joinUrl || s.teamsJoinUrl || null,
    liveStreamUrl: s.liveStreamUrl || null,
    attendanceCode: s.attendanceCode || null,
    status: (s.status as TrainingSessionStatus) || 'SCHEDULED',
    startedAt: s.startedAt ? safeIsoDate(s.startedAt) : null,
    completedAt: s.completedAt ? safeIsoDate(s.completedAt) : null,
    visibility: s.visibility || 'PUBLIC',
    inviteCode: s.inviteCode || null,
    maxParticipants: s.maxParticipants ?? null,
    recordingUrl: s.recordingUrl || null,
    recordingEmbedUrl: s.recordingEmbedUrl || null,
    createdById: s.createdById || '',
    createdAt: safeIsoDate(s.createdAt),
    updatedAt: safeIsoDate(s.updatedAt),
  }
}

function mapRegistration(r: PrismaTrainingRegistration): TrainingRegistration {
  return {
    id: r.id,
    sessionId: r.sessionId,
    courseId: r.courseId,
    userId: r.userId,
    status: r.status as 'REGISTERED' | 'ATTENDED' | 'CANCELLED',
    registeredAt: r.registeredAt ? r.registeredAt.toISOString() : new Date().toISOString(),
    updatedAt: r.updatedAt ? r.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapAttendance(a: PrismaTrainingAttendance & { user?: PrismaUser | null }): AttendanceRecord {
  return {
    id: a.id,
    sessionId: a.sessionId,
    courseId: a.courseId,
    userId: a.userId,
    name: a.user?.name || 'Learner',
    email: a.user?.email || '',
    department: a.user?.department || 'General',
    signedAt: a.signedAt ? a.signedAt.toISOString() : new Date().toISOString(),
    source: 'PORTAL',
  }
}

function mapEvaluation(e: PrismaTrainerEvaluation): TrainerEvaluation {
  return {
    id: e.id,
    sessionId: e.sessionId,
    courseId: e.courseId,
    userId: e.userId,
    contentRating: e.contentRating || 5,
    trainerRating: e.trainerRating || 5,
    usefulnessRating: e.usefulnessRating || 5,
    comments: e.comments || null,
    submittedAt: e.submittedAt ? e.submittedAt.toISOString() : new Date().toISOString(),
  }
}

function mapComment(c: PrismaTrainingSessionComment): TrainingSessionComment {
  return {
    id: c.id,
    sessionId: c.sessionId,
    userId: c.userId,
    authorName: c.authorName,
    authorRole: c.authorRole || null,
    authorDept: c.authorDept || null,
    content: c.content,
    createdAt: c.createdAt ? c.createdAt.toISOString() : new Date().toISOString(),
  }
}

function mapInvitation(i: PrismaTrainingSessionInvitation): TrainingSessionInvitation {
  return {
    id: i.id,
    sessionId: i.sessionId,
    userId: i.userId,
    email: i.email,
    inviteCode: i.inviteCode,
    status: i.status as 'INVITED' | 'ATTENDED',
    createdAt: i.createdAt ? i.createdAt.toISOString() : new Date().toISOString(),
  }
}

export async function getTrainingSessionsForCourse(courseId: string): Promise<TrainingSession[]> {
  if (!courseId) return []
  try {
    const sessions = await prisma.trainingSession.findMany({
      where: { courseId },
      orderBy: { startsAt: 'asc' },
    })
    return sessions.map(mapSession)
  } catch (err) {
    console.error('[getTrainingSessionsForCourse] Error:', err)
    return []
  }
}

export async function getTrainingSessionById(sessionId: string): Promise<TrainingSession | null> {
  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
  })
  if (!session) return null
  return mapSession(session)
}

export async function getSessionRegistration(
  sessionId: string,
  userId: string,
): Promise<TrainingRegistration | null> {
  const reg = await prisma.trainingRegistration.findUnique({
    where: {
      sessionId_userId: { sessionId, userId },
    },
  })
  if (!reg) return null
  return mapRegistration(reg)
}

export async function getSessionAttendance(
  sessionId: string,
  userId: string,
): Promise<AttendanceRecord | null> {
  const att = await prisma.trainingAttendance.findUnique({
    where: {
      sessionId_userId: { sessionId, userId },
    },
    include: { user: true },
  })
  if (!att) return null
  return mapAttendance(att)
}

export async function getTrainerEvaluation(
  sessionId: string,
  userId: string,
): Promise<TrainerEvaluation | null> {
  const ev = await prisma.trainerEvaluation.findUnique({
    where: {
      sessionId_userId: { sessionId, userId },
    },
  })
  if (!ev) return null
  return mapEvaluation(ev)
}

export async function getTrainingSessionViewsForUser(
  courseId: string,
  userId: string,
): Promise<TrainingSessionView[]> {
  const sessions = await getTrainingSessionsForCourse(courseId)

  return Promise.all(
    sessions.map(async (session) => {
      const [registration, attendance, evaluation] = await Promise.all([
        getSessionRegistration(session.id, userId),
        getSessionAttendance(session.id, userId),
        getTrainerEvaluation(session.id, userId),
      ])
      return {
        ...session,
        registration,
        attendance,
        evaluation,
      }
    }),
  )
}

export async function getRegistrationsForSession(sessionId: string): Promise<TrainingRegistration[]> {
  const regs = await prisma.trainingRegistration.findMany({
    where: { sessionId },
  })
  return regs.map(mapRegistration)
}

export async function getAllTrainingSessions(): Promise<(TrainingSession & { courseTitle?: string; courseCode?: string })[]> {
  try {
    const sessions = await prisma.trainingSession.findMany({
      orderBy: { startsAt: 'asc' },
      include: { course: { select: { title: true, code: true } } },
    })
    return sessions.map((s) => ({
      ...mapSession(s),
      courseTitle: s.course?.title || 'QMS Training',
      courseCode: s.course?.code || 'QMS',
    }))
  } catch (err) {
    console.error('getAllTrainingSessions error:', err)
    return []
  }
}

/**
 * Returns training sessions the user can access:
 * - Session must belong to a published course the user can access (public or assigned)
 * - If session is PUBLIC, visible to all eligible users
 * - If session is PRIVATE, visible ONLY if user is invited or registered
 */
export async function getTrainingSessionsForUser(userId: string): Promise<(TrainingSession & { courseTitle?: string; courseCode?: string })[]> {
  try {
    const sessions = await prisma.trainingSession.findMany({
      where: {
        course: {
          status: 'PUBLISHED',
          OR: [
            { visibility: 'PUBLIC' },
            { assignments: { some: { userId } } },
          ],
        },
        OR: [
          { visibility: 'PUBLIC' },
          { invitations: { some: { userId } } },
          { registrations: { some: { userId } } },
        ],
      },
      orderBy: { startsAt: 'asc' },
      include: { course: { select: { title: true, code: true } } },
    })
    return sessions.map((s) => ({
      ...mapSession(s),
      courseTitle: s.course?.title || 'QMS Training',
      courseCode: s.course?.code || 'QMS',
    }))
  } catch (err) {
    console.error('getTrainingSessionsForUser error:', err)
    return []
  }
}

export async function getSessionComments(sessionId: string): Promise<TrainingSessionComment[]> {
  try {
    const comments = await prisma.trainingSessionComment.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    })
    return comments.map(mapComment)
  } catch (err) {
    console.error('getSessionComments error:', err)
    return []
  }
}

export async function getSessionInvitation(sessionId: string, userId: string): Promise<TrainingSessionInvitation | null> {
  try {
    const inv = await prisma.trainingSessionInvitation.findUnique({
      where: { sessionId_userId: { sessionId, userId } },
    })
    return inv ? mapInvitation(inv) : null
  } catch {
    return null
  }
}

export async function getSessionInvitations(sessionId: string): Promise<TrainingSessionInvitation[]> {
  try {
    const invs = await prisma.trainingSessionInvitation.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    })
    return invs.map(mapInvitation)
  } catch {
    return []
  }
}

export async function verifySessionAccess(
  sessionId: string,
  userId: string,
  inviteCode?: string
): Promise<{ hasAccess: boolean; reason?: string }> {
  try {
    const session = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
      include: {
        course: { select: { visibility: true, assignments: { where: { userId } } } },
        invitations: { where: { userId } },
        registrations: { where: { userId } },
      },
    })

    if (!session) {
      return { hasAccess: false, reason: 'Training session not found.' }
    }

    // Admins and supervisors always have access
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    })
    if (user?.role === 'ADMIN' || user?.role === 'SUPERVISOR') {
      return { hasAccess: true }
    }

    // Check if an invite code was provided that matches the session's inviteCode
    const normalizedInviteCode = inviteCode?.trim().toUpperCase()
    if (normalizedInviteCode && (
      session.inviteCode?.toUpperCase() === normalizedInviteCode ||
      session.invitations.some((invitation) => invitation.inviteCode.toUpperCase() === normalizedInviteCode)
    )) {
      return { hasAccess: true }
    }

    // If session is public, check course accessibility
    if (session.visibility === 'PUBLIC') {
      if (session.course.visibility === 'PUBLIC' || session.course.assignments.length > 0) {
        return { hasAccess: true }
      }
    }

    // If private, check if user is invited or registered
    if (session.invitations.length > 0 || session.registrations.some((r) => r.status === 'REGISTERED' || r.status === 'ATTENDED')) {
      return { hasAccess: true }
    }

    return { hasAccess: false, reason: 'This session is private. An invitation or invite code is required.' }
  } catch (err) {
    console.error('verifySessionAccess error:', err)
    return { hasAccess: false, reason: 'Verification error' }
  }
}

export async function getAllScheduledTrainingSessionsWithAccess(userId: string): Promise<ScheduledSessionWithAccess[]> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    })
    const isPrivileged = user?.role === 'ADMIN' || user?.role === 'SUPERVISOR'

    const sessions = await prisma.trainingSession.findMany({
      where: {
        course: { status: 'PUBLISHED' },
      },
      orderBy: { startsAt: 'asc' },
      include: {
        course: {
          select: {
            title: true,
            code: true,
            visibility: true,
            assignments: { where: { userId } },
          },
        },
        invitations: { where: { userId } },
        registrations: { where: { userId } },
      },
    })

    return sessions.map((s) => {
      const isPublic = s.visibility === 'PUBLIC'
      const isCourseAccessible = s.course.visibility === 'PUBLIC' || s.course.assignments.length > 0
      const hasInvitation = s.invitations.length > 0 && s.invitations[0].status !== 'CANCELLED'
      const userReg = s.registrations[0]
      const hasApprovedReg = userReg && (userReg.status === 'REGISTERED' || userReg.status === 'ATTENDED')
      
      const hasAccess = isPrivileged || (isPublic && isCourseAccessible) || hasInvitation || Boolean(hasApprovedReg)
      
      let requestStatus: ScheduledSessionWithAccess['requestStatus'] = 'NONE'
      if (userReg) {
        if (userReg.status === 'REQUESTED') requestStatus = 'REQUESTED'
        else if (userReg.status === 'REGISTERED') requestStatus = 'REGISTERED'
        else if (userReg.status === 'ATTENDED') requestStatus = 'ATTENDED'
        else if (userReg.status === 'REJECTED') requestStatus = 'REJECTED'
      }

      return {
        ...mapSession(s),
        courseTitle: s.course.title,
        courseCode: s.course.code,
        hasAccess,
        isRegistered: Boolean(hasApprovedReg),
        requestStatus,
      }
    })
  } catch (err) {
    console.error('getAllScheduledTrainingSessionsWithAccess error:', err)
    return []
  }
}

export async function getSessionAccessRequestsForCourse(courseId: string): Promise<SessionAccessRequest[]> {
  try {
    const requests = await prisma.trainingRegistration.findMany({
      where: {
        courseId,
        status: 'REQUESTED',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
          },
        },
        session: {
          select: {
            id: true,
            title: true,
            startsAt: true,
          },
        },
      },
      orderBy: { registeredAt: 'desc' },
    })

    return requests.map((r) => ({
      id: r.id,
      sessionId: r.sessionId,
      courseId: r.courseId,
      userId: r.userId,
      status: r.status,
      registeredAt: safeIsoDate(r.registeredAt),
      user: {
        id: r.user?.id || r.userId,
        name: r.user?.name || 'Officer',
        email: r.user?.email || '',
        department: r.user?.department || null,
      },
      session: r.session
        ? {
            id: r.session.id,
            title: r.session.title || 'Live Session',
            startsAt: safeIsoDate(r.session.startsAt),
          }
        : null,
    }))
  } catch (err) {
    console.error('getSessionAccessRequestsForCourse error:', err)
    return []
  }
}

export async function getTrainingSessionWithDetails(
  sessionId: string,
  userId: string,
  inviteCode?: string
): Promise<TrainingSessionDetail | null> {
  try {
    const session = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
      include: {
        course: { select: { title: true, code: true, visibility: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        _count: { select: { registrations: true } },
      },
    })

    if (!session) return null

    const [registration, attendance, evaluation, invitation, accessCheck] = await Promise.all([
      getSessionRegistration(sessionId, userId),
      getSessionAttendance(sessionId, userId),
      getTrainerEvaluation(sessionId, userId),
      getSessionInvitation(sessionId, userId),
      verifySessionAccess(sessionId, userId, inviteCode),
    ])

    return {
      ...mapSession(session),
      registration,
      attendance,
      evaluation,
      comments: session.comments.map(mapComment),
      invitation,
      registrationCount: session._count.registrations,
      courseTitle: session.course?.title || 'QMS Course',
      courseCode: session.course?.code || 'QMS',
      hasAccess: accessCheck.hasAccess,
    }
  } catch (err) {
    console.error('getTrainingSessionWithDetails error:', err)
    return null
  }
}
