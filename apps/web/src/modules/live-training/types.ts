import type { CourseVisibility } from '@/modules/courses/types'

export type TrainingSessionStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED'
export type SessionDeliveryProvider = 'JITSI' | 'TEAMS' | 'STREAM'

export type TrainingSession = {
  id: string
  courseId: string
  title: string
  summary: string | null
  startsAt: string
  endsAt: string | null
  timezone: string
  deliveryProvider: SessionDeliveryProvider
  organizerName: string | null
  teamsJoinUrl: string | null
  teamsMeetingId: string | null
  joinUrl: string | null
  liveStreamUrl: string | null
  attendanceCode: string | null
  status: TrainingSessionStatus
  startedAt: string | null
  completedAt: string | null
  visibility: CourseVisibility
  inviteCode: string | null
  maxParticipants: number | null
  recordingUrl: string | null
  recordingEmbedUrl: string | null
  createdById: string
  createdAt: string
  updatedAt: string
}

export type TrainingRegistration = {
  id: string
  sessionId: string
  courseId: string
  userId: string
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED'
  registeredAt: string
  updatedAt: string
}

export type AttendanceRecord = {
  id: string
  sessionId: string
  courseId: string
  userId: string
  name: string
  email: string
  department: string
  signedAt: string
  source: 'PORTAL'
}

export type TrainerEvaluation = {
  id: string
  sessionId: string
  courseId: string
  userId: string
  contentRating: number
  trainerRating: number
  usefulnessRating: number
  comments: string | null
  submittedAt: string
}

export type TrainingSessionComment = {
  id: string
  sessionId: string
  userId: string
  authorName: string
  authorRole: string | null
  authorDept: string | null
  content: string
  createdAt: string
}

export type TrainingSessionInvitation = {
  id: string
  sessionId: string
  userId: string
  email: string
  inviteCode: string
  status: 'INVITED' | 'ATTENDED'
  createdAt: string
}

export type TrainingSessionView = TrainingSession & {
  registration: TrainingRegistration | null
  attendance: AttendanceRecord | null
  evaluation: TrainerEvaluation | null
}

export type TrainingSessionDetail = TrainingSession & {
  registration: TrainingRegistration | null
  attendance: AttendanceRecord | null
  evaluation: TrainerEvaluation | null
  comments: TrainingSessionComment[]
  invitation: TrainingSessionInvitation | null
  registrationCount: number
  courseTitle: string
  courseCode: string
  hasAccess: boolean
}

export type SessionAccessRequest = {
  id: string
  sessionId: string
  courseId: string
  userId: string
  status: string
  registeredAt: string
  user: {
    id: string
    name: string
    email: string
    department: string | null
  }
  session?: {
    id: string
    title: string
    startsAt: string
  } | null
}

export type ScheduledSessionWithAccess = TrainingSession & {
  courseTitle: string
  courseCode: string
  hasAccess: boolean
  isRegistered: boolean
  requestStatus: 'NONE' | 'REQUESTED' | 'REGISTERED' | 'ATTENDED' | 'REJECTED'
}
