'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { TrainingSession } from '@/modules/live-training/types'
import { startLiveSessionAndNotifyAction } from '@/modules/live-training/actions'

type Props = {
  courseId: string
  courseCode: string
  courseTitle: string
  courseCategory?: string | null
  sessions: TrainingSession[]
  canEdit: boolean
}

export function LiveCourseStudioHubClient({
  courseCode,
  courseTitle,
  courseCategory,
  sessions = [],
  canEdit,
}: Props) {
  const [isPending, startTransition] = useTransition()
  const [copiedPin, setCopiedPin] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [hostActionMsg, setHostActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const safeSessions = Array.isArray(sessions) ? sessions : []
  const primarySession = safeSessions.length > 0 ? safeSessions[0] : null
  const isCompleted = primarySession?.status === 'COMPLETED'

  function handleCopyPIN() {
    if (!primarySession?.attendanceCode) return
    navigator.clipboard.writeText(primarySession.attendanceCode)
    setCopiedPin(true)
    setTimeout(() => setCopiedPin(false), 2500)
  }

  function handleCopyTraineeLink() {
    if (!primarySession) return
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const link = `${origin}/dashboard/live/${primarySession.id}`
    navigator.clipboard.writeText(link)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
  }

  function handleStartMeeting() {
    if (!primarySession) return
    setHostActionMsg(null)
    startTransition(async () => {
      try {
        const res = await startLiveSessionAndNotifyAction(primarySession.id)
        if (res.success) {
          setHostActionMsg({
            type: 'success',
            text: res.message || 'Meeting started. Registered officers have received notifications.',
          })
          if (res.classroomUrl) {
            window.open(res.classroomUrl, '_blank')
          }
        } else {
          setHostActionMsg({ type: 'error', text: res.message || 'Failed to start meeting.' })
        }
      } catch (err: any) {
        setHostActionMsg({ type: 'error', text: err?.message || 'Error starting meeting.' })
      }
    })
  }

  function scrollToSection(sectionId: string) {
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div style={{ marginBottom: '2rem' }}>
      {/* Live Training Flight Deck Banner */}
      <div
        style={{
          background: '#064e3b',
          color: '#ffffff',
          borderRadius: '12px',
          padding: '1.75rem',
          border: '1px solid #059669',
          boxShadow: '0 4px 12px rgba(6, 78, 59, 0.15)',
          marginBottom: '1.25rem',
          position: 'relative',
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: '#10b981',
                    color: '#022c22',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#022c22',
                      display: 'inline-block',
                    }}
                  />
                  Live Training Operations
                </span>

                <span
                  style={{
                    fontSize: '0.76rem',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    background: 'rgba(255,255,255,0.15)',
                    color: '#e2e8f0',
                    fontWeight: 600,
                  }}
                >
                  {safeSessions.length > 0 ? `${safeSessions.length} Session(s) Configured` : 'Standby / No Session'}
                </span>

                {courseCategory && (
                  <span
                    style={{
                      fontSize: '0.76rem',
                      padding: '0.25rem 0.65rem',
                      borderRadius: '6px',
                      background: 'rgba(5, 150, 105, 0.25)',
                      color: '#a7f3d0',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      fontWeight: 600,
                    }}
                  >
                    {courseCategory}
                  </span>
                )}
              </div>

              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: '#ffffff', letterSpacing: '-0.01em' }}>
                {courseTitle}
              </h2>
              <p style={{ margin: '0.4rem 0 0', color: '#a7f3d0', fontSize: '0.88rem', maxWidth: '680px', lineHeight: 1.5 }}>
                Training Flight Deck: Virtual classroom controls, attendance PIN broadcasting, audience enrollment, and attendee verification.
              </p>
            </div>

            {/* Quick Host Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              {primarySession && !isCompleted && canEdit && (
                <button
                  type="button"
                  onClick={handleStartMeeting}
                  disabled={isPending}
                  style={{
                    background: '#dc2626',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.65rem 1.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: isPending ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 6px rgba(220, 38, 38, 0.3)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  {isPending ? 'Notifying Attendees...' : 'Start Meeting as Host'}
                </button>
              )}

              <Link
                href={`/courses/${courseCode}?preview=true`}
                target="_blank"
                style={{
                  backgroundColor: '#ffffff',
                  color: '#064e3b',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  padding: '0.65rem 1.25rem',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}
              >
                Preview Live Classroom
              </Link>
            </div>
          </div>

          {/* Telemetry Quick Bar */}
          {primarySession && (
            <div
              style={{
                marginTop: '1.25rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid rgba(255,255,255,0.15)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
                fontSize: '0.85rem',
              }}
            >
              <div>
                <span style={{ color: '#a7f3d0', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Scheduled Date and Time
                </span>
                <strong style={{ color: '#ffffff', fontSize: '0.92rem' }}>
                  {(() => {
                    const d = new Date(primarySession.startsAt)
                    if (isNaN(d.getTime())) return 'Date TBA'
                    return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })} at ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })}`
                  })()}
                </strong>
              </div>

              <div>
                <span style={{ color: '#a7f3d0', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Official Attendance Code
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.15rem' }}>
                  <code style={{ background: '#ecfdf5', color: '#064e3b', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', fontSize: '0.92rem' }}>
                    {primarySession.attendanceCode || 'AUTO'}
                  </code>
                  {primarySession.attendanceCode && (
                    <button
                      type="button"
                      onClick={handleCopyPIN}
                      style={{
                        background: copiedPin ? '#10b981' : 'rgba(255,255,255,0.2)',
                        color: copiedPin ? '#022c22' : '#ffffff',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {copiedPin ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span style={{ color: '#a7f3d0', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Delivery Platform
                </span>
                <strong style={{ color: '#ffffff', fontSize: '0.92rem' }}>
                  {primarySession.teamsJoinUrl ? 'Microsoft Teams Room' : primarySession.liveStreamUrl ? 'Secure Live Stream' : 'NAFDAC WebRTC Room'}
                </strong>
              </div>

              <div>
                <span style={{ color: '#a7f3d0', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Trainee Join Link
                </span>
                <button
                  type="button"
                  onClick={handleCopyTraineeLink}
                  style={{
                    marginTop: '0.2rem',
                    background: copiedLink ? '#10b981' : 'rgba(255,255,255,0.18)',
                    color: copiedLink ? '#022c22' : '#ffffff',
                    border: '1px solid rgba(255,255,255,0.3)',
                    borderRadius: '6px',
                    padding: '3px 10px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copiedLink ? 'Join Link Copied' : 'Copy Trainee Link'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {hostActionMsg && (
        <div
          style={{
            margin: '1rem 0',
            padding: '0.85rem 1.15rem',
            borderRadius: '8px',
            fontSize: '0.88rem',
            fontWeight: 700,
            background: hostActionMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: hostActionMsg.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${hostActionMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          {hostActionMsg.text}
        </div>
      )}

      {/* Quick Navigation Jump Bar */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '2px solid #e2e8f0',
          paddingBottom: '0.5rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => scrollToSection('stage-1-pretest-section')}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            backgroundColor: '#ffffff',
            color: '#0f5132',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Stage 1: Pre-Test (5 min)
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('stage-2-live-classes-section')}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            backgroundColor: '#ffffff',
            color: '#0f5132',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Stage 2: Live Classroom
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('stage-3-posttest-section')}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            backgroundColor: '#ffffff',
            color: '#0f5132',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Stage 3: Post-Test (5 min)
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('stage-4-attendance-section')}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            backgroundColor: '#ffffff',
            color: '#0f5132',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Stage 4: Attendance &amp; Audience
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('course-settings-section')}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            backgroundColor: '#ffffff',
            color: '#334155',
            fontWeight: 600,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Course Metadata &amp; Policies
        </button>
      </div>
    </div>
  )
}
