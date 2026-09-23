import { prisma } from '@/lib/prisma'
import type {
  AttendanceRecord,
  TrainerEvaluation,
  TrainingRegistration,
  TrainingSession,
  TrainingSessionView,
  TrainingSessionStatus,
} from './types'

function mapSession(s: any): TrainingSession {
  return {
    id: s.id,
    courseId: s.courseId,
    title: s.title,
    summary: s.summary || null,
    startsAt: s.startsAt ? s.startsAt.toISOString() : new Date().toISOString(),
    endsAt: s.endsAt ? s.endsAt.toISOString() : null,
    timezone: s.timezone || 'Africa/Lagos',
    organizerName: s.trainerName || null,
    teamsJoinUrl: s.teamsJoinUrl || null,
    teamsMeetingId: s.teamsMeetingId || null,
    attendanceCode: s.attendanceCode || null,
    status: s.status as TrainingSessionStatus,
    recordingUrl: s.recordingUrl || null,
    recordingEmbedUrl: s.recordingEmbedUrl || null,
    createdById: s.createdById,
    createdAt: s.createdAt ? s.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: s.updatedAt ? s.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapRegistration(r: any): TrainingRegistration {
  return {
    id: r.id,
    sessionId: r.sessionId,
    courseId: r.courseId,
    userId: r.userId,
    status: r.status as any,
    registeredAt: r.registeredAt ? r.registeredAt.toISOString() : new Date().toISOString(),
    updatedAt: r.updatedAt ? r.updatedAt.toISOString() : new Date().toISOString(),
  }
}

function mapAttendance(a: any): AttendanceRecord {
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

function mapEvaluation(e: any): TrainerEvaluation {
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

export async function getTrainingSessionsForCourse(courseId: string): Promise<TrainingSession[]> {
  const sessions = await prisma.trainingSession.findMany({
    where: { courseId },
    orderBy: { startsAt: 'asc' },
  })
  return sessions.map(mapSession)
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
    sessions.map(async (session) => ({
      ...session,
      registration: await getSessionRegistration(session.id, userId),
      attendance: await getSessionAttendance(session.id, userId),
      evaluation: await getTrainerEvaluation(session.id, userId),
    })),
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
    return sessions.map((s: any) => ({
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
 * Returns training sessions only for courses the user can access:
 * - PUBLIC published courses (visible to everyone)
 * - PRIVATE published courses the user is explicitly assigned to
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
      },
      orderBy: { startsAt: 'asc' },
      include: { course: { select: { title: true, code: true } } },
    })
    return sessions.map((s: any) => ({
      ...mapSession(s),
      courseTitle: s.course?.title || 'QMS Training',
      courseCode: s.course?.code || 'QMS',
    }))
  } catch (err) {
    console.error('getTrainingSessionsForUser error:', err)
    return []
  }
}
