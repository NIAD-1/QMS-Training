export type TrainingSessionStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'

export type TrainingSession = {
  id: string
  courseId: string
  title: string
  summary: string | null
  startsAt: string
  endsAt: string | null
  timezone: string
  organizerName: string | null
  teamsJoinUrl: string | null
  teamsMeetingId: string | null
  attendanceCode: string | null
  status: TrainingSessionStatus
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

export type TrainingSessionView = TrainingSession & {
  registration: TrainingRegistration | null
  attendance: AttendanceRecord | null
  evaluation: TrainerEvaluation | null
}
