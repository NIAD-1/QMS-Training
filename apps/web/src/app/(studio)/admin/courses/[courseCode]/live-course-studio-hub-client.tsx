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
  childrenCockpit: React.ReactNode
  childrenSettings: React.ReactNode
  childrenMaterials: React.ReactNode
}

export function LiveCourseStudioHubClient({
  courseId,
  courseCode,
  courseTitle,
  courseCategory,
  sessions,
  canEdit,
  childrenCockpit,
  childrenSettings,
  childrenMaterials,
}: Props) {
  const [activeTab, setActiveTab] = useState<'COCKPIT' | 'SETTINGS' | 'MATERIALS'>('COCKPIT')
  const [isPending, startTransition] = useTransition()
  const [copiedPin, setCopiedPin] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [hostActionMsg, setHostActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const primarySession = sessions.length > 0 ? sessions[0] : null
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
            text: res.message || 'Meeting started! Registered officers have received notifications.',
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

  return (
    <div style={{ marginBottom: '2rem' }}>
      {/* ── INNOVATIVE LIVE MASTERCLASS FLIGHT CONTROL HUD ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #0f172a 100%)',
          color: '#ffffff',
          borderRadius: '16px',
          padding: '1.75rem',
          border: '1px solid #059669',
          boxShadow: '0 12px 32px rgba(6, 78, 59, 0.35)',
          marginBottom: '1.5rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Ambient Top Glow */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '320px',
            height: '100%',
            background: 'radial-gradient(circle at top right, rgba(16,185,129,0.18) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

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
                    fontWeight: 900,
                    letterSpacing: '0.06em',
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
                      animation: 'pulse 1.5s infinite',
                    }}
                  />
                  Live Masterclass Cockpit
                </span>

                <span
                  style={{
                    fontSize: '0.76rem',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    background: 'rgba(255,255,255,0.15)',
                    color: '#e2e8f0',
                    fontWeight: 700,
                  }}
                >
                  {sessions.length > 0 ? `${sessions.length} Session(s) Configured` : 'Standby / No Session'}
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

              <h2 style={{ fontSize: '1.5rem', fontWeight: 900, margin: 0, color: '#ffffff', letterSpacing: '-0.01em' }}>
                {courseTitle}
              </h2>
              <p style={{ margin: '0.4rem 0 0', color: '#a7f3d0', fontSize: '0.9rem', maxWidth: '680px', lineHeight: 1.5 }}>
                Masterclass Flight Deck: Real-time virtual classroom controls, encrypted PIN broadcasting, audience enrollment, and attendee check-in telemetry.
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
                    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.65rem 1.25rem',
                    fontSize: '0.9rem',
                    fontWeight: 800,
                    cursor: isPending ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(220, 38, 38, 0.4)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  {isPending ? '🚀 Pinging Attendees...' : '🎙️ Start Meeting as Host'}
                </button>
              )}

              <Link
                href={`/courses/${courseCode}?preview=true`}
                target="_blank"
                style={{
                  backgroundColor: '#ffffff',
                  color: '#064e3b',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
              >
                👁️ Test Live Player &amp; Stage ↗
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
                <span style={{ color: '#93c5fd', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Scheduled Date &amp; Time
                </span>
                <strong style={{ color: '#ffffff', fontSize: '0.92rem' }}>
                  {new Date(primarySession.startsAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} at{' '}
                  {new Date(primarySession.startsAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                </strong>
              </div>

              <div>
                <span style={{ color: '#93c5fd', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Official Attendance Code
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.15rem' }}>
                  <code style={{ background: '#ecfdf5', color: '#064e3b', fontWeight: 900, padding: '2px 8px', borderRadius: '4px', fontSize: '0.95rem' }}>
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
                      {copiedPin ? '✓ Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span style={{ color: '#93c5fd', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Delivery Platform
                </span>
                <strong style={{ color: '#ffffff', fontSize: '0.92rem' }}>
                  {primarySession.teamsJoinUrl ? 'Microsoft Teams Room' : primarySession.liveStreamUrl ? 'Secure Live Stream' : 'NAFDAC WebRTC Room'}
                </strong>
              </div>

              <div>
                <span style={{ color: '#93c5fd', fontSize: '0.75rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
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
                  {copiedLink ? '✓ Join Link Copied' : '🔗 Copy Trainee Link'}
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
            borderRadius: '10px',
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

      {/* ── COCKPIT WORKSPACE NAVIGATION TABS ── */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '2px solid #e2e8f0',
          marginBottom: '1.75rem',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('COCKPIT')}
          style={{
            padding: '0.75rem 1.4rem',
            border: 'none',
            borderBottom: activeTab === 'COCKPIT' ? '3px solid #059669' : '3px solid transparent',
            marginBottom: '-2px',
            backgroundColor: activeTab === 'COCKPIT' ? '#ffffff' : 'transparent',
            color: activeTab === 'COCKPIT' ? '#064e3b' : '#64748b',
            fontWeight: activeTab === 'COCKPIT' ? 900 : 600,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderTopLeftRadius: '8px',
            borderTopRightRadius: '8px',
            transition: 'all 0.15s ease',
          }}
        >
          <span>🎙️</span> Live Stage &amp; Broadcast Operations
          <span style={{ fontSize: '0.72rem', backgroundColor: activeTab === 'COCKPIT' ? '#10b981' : '#e2e8f0', color: activeTab === 'COCKPIT' ? '#022c22' : '#475569', padding: '1px 7px', borderRadius: '999px', fontWeight: 800 }}>
            Active
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SETTINGS')}
          style={{
            padding: '0.75rem 1.4rem',
            border: 'none',
            borderBottom: activeTab === 'SETTINGS' ? '3px solid #059669' : '3px solid transparent',
            marginBottom: '-2px',
            backgroundColor: activeTab === 'SETTINGS' ? '#ffffff' : 'transparent',
            color: activeTab === 'SETTINGS' ? '#064e3b' : '#64748b',
            fontWeight: activeTab === 'SETTINGS' ? 900 : 600,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderTopLeftRadius: '8px',
            borderTopRightRadius: '8px',
            transition: 'all 0.15s ease',
          }}
        >
          <span>⚙️</span> Metadata &amp; Compliance Rules
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('MATERIALS')}
          style={{
            padding: '0.75rem 1.4rem',
            border: 'none',
            borderBottom: activeTab === 'MATERIALS' ? '3px solid #059669' : '3px solid transparent',
            marginBottom: '-2px',
            backgroundColor: activeTab === 'MATERIALS' ? '#ffffff' : 'transparent',
            color: activeTab === 'MATERIALS' ? '#064e3b' : '#64748b',
            fontWeight: activeTab === 'MATERIALS' ? 900 : 600,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderTopLeftRadius: '8px',
            borderTopRightRadius: '8px',
            transition: 'all 0.15s ease',
          }}
        >
          <span>📚</span> Handouts &amp; Certification Post-Test
        </button>
      </div>

      {/* ── WORKSPACE CONTENT ── */}
      {activeTab === 'COCKPIT' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {childrenCockpit}
        </div>
      )}

      {activeTab === 'SETTINGS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {childrenSettings}
        </div>
      )}

      {activeTab === 'MATERIALS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div
            style={{
              padding: '1.25rem 1.5rem',
              background: '#f8fafc',
              borderRadius: '12px',
              border: '1.5px solid #cbd5e1',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <span style={{ fontSize: '1.8rem' }}>ℹ️</span>
            <div>
              <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem' }}>
                Supplementary Materials &amp; Certification Post-Tests
              </div>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: '#64748b', lineHeight: 1.45 }}>
                In Live Masterclasses, primary instruction occurs in the live virtual classroom. The curriculum items below are optional resources (lecture slide decks, policy guidelines, and comprehension post-tests) that trainees can reference after attending the session.
              </p>
            </div>
          </div>
          {childrenMaterials}
        </div>
      )}
    </div>
  )
}
