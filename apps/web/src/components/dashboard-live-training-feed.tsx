'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'

import { registerForTrainingSessionAction, submitSessionAttendanceAction } from '@/modules/live-training/actions'

type LiveTrainingFeedItem = {
  id: string
  courseId: string
  courseCode: string
  courseTitle: string
  title: string
  startsAt: string
  timezone: string
  teamsJoinUrl: string | null
  isRegistered: boolean
}

function formatSessionDate(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function DashboardLiveTrainingFeed({ sessions }: { sessions: LiveTrainingFeedItem[] }) {
  const [registered, setRegistered] = useState(() => new Set(sessions.filter((session) => session.isRegistered).map((session) => session.id)))
  const [attended, setAttended] = useState<Set<string>>(new Set())
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (sessions.length === 0) {
    return (
      <p className="panel-copy">
        No upcoming live training sessions for your active assignments.
      </p>
    )
  }

  function handleRegister(session: LiveTrainingFeedItem) {
    setPendingSessionId(session.id)
    startTransition(async () => {
      const response = await registerForTrainingSessionAction(session.id, session.courseId)

      if (response.success) {
        setRegistered((current) => new Set(current).add(session.id))
      }

      setPendingSessionId(null)
    })
  }

  function handleAttendanceSubmit(session: LiveTrainingFeedItem, formData: FormData) {
    setErrorMsg(null)
    setPendingSessionId(session.id)
    startTransition(async () => {
      const response = await submitSessionAttendanceAction(session.id, session.courseId, formData)
      if (response.success) {
        setAttended((current) => new Set(current).add(session.id))
      } else {
        setErrorMsg(response.message)
      }
      setPendingSessionId(null)
    })
  }

  return (
    <div className="live-feed-list">
      {sessions.map((session) => {
        const isRegistered = registered.has(session.id)
        const isAttended = attended.has(session.id)

        return (
          <article key={session.id} className="live-feed-item" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div className="live-feed-date" style={{ minWidth: '120px' }}>
                <strong>{formatSessionDate(session.startsAt)}</strong>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{session.timezone}</span>
              </div>

              <div className="live-feed-copy" style={{ flex: 1 }}>
                <div className="course-topline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span className="course-code" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>{session.courseCode}</span>
                  <span className="status-pill" data-tone="info" style={{ fontSize: '0.75rem' }}>Teams session</span>
                  {isAttended && <span className="status-pill" data-tone="success" style={{ fontSize: '0.75rem' }}>Attended</span>}
                </div>
                <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '1.1rem', color: '#0f172a' }}>{session.title}</h4>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b' }}>{session.courseTitle}</p>
              </div>

              <div className="live-feed-actions" style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                {!isRegistered && (
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => handleRegister(session)}
                    disabled={isPending && pendingSessionId === session.id}
                  >
                    {isPending && pendingSessionId === session.id ? 'Registering...' : 'Register'}
                  </button>
                )}

                {isRegistered && session.teamsJoinUrl && (
                  <a className="button-primary" href={session.teamsJoinUrl} target="_blank" rel="noreferrer">
                    Join Teams
                  </a>
                )}

                <Link className="button-secondary" href={`/courses/${encodeURIComponent(session.courseCode)}#live-sessions`}>
                  Course page
                </Link>
              </div>
            </div>

            {isRegistered && !isAttended && (
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '0.5rem' }}>
                <p style={{ fontSize: '0.85rem', color: '#475569', margin: '0 0 0.5rem 0', fontWeight: 600 }}>Mark Attendance</p>
                <form action={(fd) => handleAttendanceSubmit(session, fd)} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input 
                    type="text" 
                    name="attendanceCode" 
                    placeholder="Enter code provided by trainer..." 
                    required 
                    style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }} 
                  />
                  <button 
                    type="submit" 
                    className="button-primary" 
                    disabled={isPending && pendingSessionId === session.id}
                    style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                  >
                    {isPending && pendingSessionId === session.id ? 'Submitting...' : 'Submit Code'}
                  </button>
                </form>
                {errorMsg && pendingSessionId === session.id && (
                  <p style={{ color: '#dc2626', fontSize: '0.8rem', margin: '0.5rem 0 0 0' }}>{errorMsg}</p>
                )}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
