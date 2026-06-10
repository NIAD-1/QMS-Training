import { adminDb } from '@/lib/firebase-admin'

import type {
  AttendanceRecord,
  TrainerEvaluation,
  TrainingRegistration,
  TrainingSession,
  TrainingSessionView,
} from './types'

function sortByStartDate(a: TrainingSession, b: TrainingSession) {
  return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
}

export async function getTrainingSessionsForCourse(courseId: string): Promise<TrainingSession[]> {
  const snapshot = await adminDb
    .collection('training_sessions')
    .where('courseId', '==', courseId)
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as TrainingSession)
    .sort(sortByStartDate)
}

export async function getTrainingSessionById(sessionId: string): Promise<TrainingSession | null> {
  const doc = await adminDb.collection('training_sessions').doc(sessionId).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as TrainingSession
}

export async function getSessionRegistration(
  sessionId: string,
  userId: string,
): Promise<TrainingRegistration | null> {
  const doc = await adminDb.collection('training_registrations').doc(`${sessionId}_${userId}`).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as TrainingRegistration
}

export async function getSessionAttendance(
  sessionId: string,
  userId: string,
): Promise<AttendanceRecord | null> {
  const doc = await adminDb.collection('training_attendance').doc(`${sessionId}_${userId}`).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as AttendanceRecord
}

export async function getTrainerEvaluation(
  sessionId: string,
  userId: string,
): Promise<TrainerEvaluation | null> {
  const doc = await adminDb.collection('trainer_evaluations').doc(`${sessionId}_${userId}`).get()
  if (!doc.exists) return null
  return { id: doc.id, ...doc.data() } as TrainerEvaluation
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
  const snapshot = await adminDb
    .collection('training_registrations')
    .where('sessionId', '==', sessionId)
    .get()

  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as TrainingRegistration)
}
