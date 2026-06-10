'use client'

import { useRef, useState, useTransition } from 'react'

import {
  registerForTrainingSessionAction,
  submitSessionAttendanceAction,
  submitTrainerEvaluationAction,
} from '@/modules/live-training/actions'
import type { TrainingSessionView } from '@/modules/live-training/types'

function formatSessionDate(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

type Props = {
  session: TrainingSessionView
}

export function LiveSessionCard({ session }: Props) {
  const [message, setMessage] = useState('')
  const [isPending, startTransition] = useTransition()
  const attendanceFormRef = useRef<HTMLFormElement>(null)
  const evaluationFormRef = useRef<HTMLFormElement>(null)

  const isRegistered = Boolean(session.registration)
  const hasAttended = Boolean(session.attendance)
  const hasEvaluation = Boolean(session.evaluation)
  const canJoin = Boolean(session.teamsJoinUrl && isRegistered)

  function handleRegister() {
    startTransition(async () => {
      const response = await registerForTrainingSessionAction(session.id, session.courseId)
      setMessage(response.message ?? (response.success ? 'Registration confirmed.' : 'Unable to register.'))
    })
  }

  function handleAttendance(formData: FormData) {
    startTransition(async () => {
      const response = await submitSessionAttendanceAction(session.id, session.courseId, formData)
      setMessage(response.message ?? (response.success ? 'Attendance recorded.' : 'Unable to record attendance.'))
      if (response.success) attendanceFormRef.current?.reset()
    })
  }

  function handleEvaluation(formData: FormData) {
    startTransition(async () => {
      const response = await submitTrainerEvaluationAction(session.id, session.courseId, formData)
      setMessage(response.message ?? (response.success ? 'Evaluation submitted.' : 'Unable to submit evaluation.'))
      if (response.success) evaluationFormRef.current?.reset()
    })
  }

  return (
    <article className="live-session-card">
      <div className="live-session-main">
        <div className="live-session-topline">
          <span className="status-pill" data-tone={session.status === 'COMPLETED' ? 'success' : 'info'}>
            {session.status === 'SCHEDULED' ? 'Live session' : session.status.toLowerCase()}
          </span>
          <span className="stage-meta">{formatSessionDate(session.startsAt)} {session.timezone}</span>
        </div>

        <div>
          <h3>{session.title}</h3>
          {session.summary && <p className="panel-copy">{session.summary}</p>}
          {session.organizerName && <p className="stage-meta">Trainer: {session.organizerName}</p>}
        </div>

        <div className="live-session-actions">
          {!isRegistered && (
            <button type="button" className="button-primary" onClick={handleRegister} disabled={isPending}>
              {isPending ? 'Registering...' : 'Register'}
            </button>
          )}

          {isRegistered && (
            <span className="status-pill" data-tone="success">Registered</span>
          )}

          {canJoin && (
            <a className="button-secondary" href={session.teamsJoinUrl ?? '#'} target="_blank" rel="noreferrer">
              Join in Microsoft Teams
            </a>
          )}
        </div>

        {message && (
          <p className="stage-meta" aria-live="polite">{message}</p>
        )}

        {isRegistered && !hasAttended && (
          <form ref={attendanceFormRef} action={handleAttendance} className="attendance-form">
            <div className="field-stack">
              <span>Attendance code</span>
              <input name="attendanceCode" placeholder="Enter code shared by trainer" />
            </div>
            <button type="submit" className="button-secondary" disabled={isPending}>
              Sign attendance
            </button>
          </form>
        )}

        {hasAttended && !hasEvaluation && (
          <form ref={evaluationFormRef} action={handleEvaluation} className="evaluation-form">
            <div className="form-grid form-grid-compact">
              <label className="field-stack">
                <span>Content</span>
                <select name="contentRating" required defaultValue="">
                  <option value="" disabled>Rate</option>
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Good</option>
                  <option value="3">3 - Fair</option>
                  <option value="2">2 - Needs work</option>
                  <option value="1">1 - Poor</option>
                </select>
              </label>
              <label className="field-stack">
                <span>Trainer</span>
                <select name="trainerRating" required defaultValue="">
                  <option value="" disabled>Rate</option>
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Good</option>
                  <option value="3">3 - Fair</option>
                  <option value="2">2 - Needs work</option>
                  <option value="1">1 - Poor</option>
                </select>
              </label>
              <label className="field-stack">
                <span>Usefulness</span>
                <select name="usefulnessRating" required defaultValue="">
                  <option value="" disabled>Rate</option>
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Good</option>
                  <option value="3">3 - Fair</option>
                  <option value="2">2 - Needs work</option>
                  <option value="1">1 - Poor</option>
                </select>
              </label>
            </div>
            <label className="field-stack">
              <span>Feedback</span>
              <textarea name="comments" rows={3} placeholder="Share what worked well or what should improve" />
            </label>
            <button type="submit" className="button-primary" disabled={isPending}>
              Submit trainer evaluation
            </button>
          </form>
        )}
      </div>

      {(session.recordingEmbedUrl || session.recordingUrl) && (
        <div className="live-session-recording">
          <p className="panel-label">Recording</p>
          {session.recordingEmbedUrl ? (
            <div className="stream-stage">
              <iframe
                className="stream-frame"
                src={session.recordingEmbedUrl}
                title={`${session.title} recording`}
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <a className="resource-link" href={session.recordingUrl ?? '#'} target="_blank" rel="noreferrer">
              <span>Open recording</span>
              <small>Stored in Microsoft 365</small>
            </a>
          )}
        </div>
      )}
    </article>
  )
}
