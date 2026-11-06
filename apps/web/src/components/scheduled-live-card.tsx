'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { ScheduledSessionWithAccess } from '@/modules/live-training/types'
import {
  requestSessionAccessAction,
  unlockPrivateSessionAction,
  startLiveSessionAndNotifyAction,
} from '@/modules/live-training/actions'

type Props = {
  session: ScheduledSessionWithAccess
  isAdminOrSupervisor: boolean
}

export function ScheduledLiveCard({ session, isAdminOrSupervisor }: Props) {
  const [hasAccess, setHasAccess] = useState(session.hasAccess)
  const [requestStatus, setRequestStatus] = useState(session.requestStatus)
  const [showCodeInput, setShowCodeInput] = useState(false)
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()
  const [isStarting, setIsStarting] = useState(false)

  function handleStartMeeting() {
    setActionMessage(null)
    setIsStarting(true)
    startTransition(async () => {
      try {
        const res = await startLiveSessionAndNotifyAction(session.id)
        if (res.success) {
          setActionMessage({ type: 'success', text: res.message })
          if (res.classroomUrl) {
            window.open(res.classroomUrl, '_blank')
          }
        } else {
          setActionMessage({ type: 'error', text: res.message || 'Failed to start meeting.' })
        }
      } catch (err: any) {
        setActionMessage({ type: 'error', text: err?.message || 'Error starting meeting.' })
      } finally {
        setIsStarting(false)
      }
    })
  }

  const startDate = new Date(session.startsAt)
  const dateStr = startDate.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const timeStr = startDate.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
  const isPrivate = session.visibility === 'PRIVATE'

  function handleRequestAccess() {
    setActionMessage(null)
    startTransition(async () => {
      const res = await requestSessionAccessAction(session.id)
      if (res.success) {
        setRequestStatus('REQUESTED')
        setActionMessage({
          type: 'success',
          text: 'Access request submitted. The course coordinator has been notified.',
        })
      } else {
        setActionMessage({
          type: 'error',
          text: res.message || 'Unable to submit request.',
        })
      }
    })
  }

  function handleUnlockWithCode(formData: FormData) {
    setActionMessage(null)
    startTransition(async () => {
      const res = await unlockPrivateSessionAction(session.id, formData)
      if (res.success) {
        setHasAccess(true)
        setShowCodeInput(false)
        setActionMessage({
          type: 'success',
          text: 'Private session unlocked successfully. You can now enter the classroom.',
        })
      } else {
        setActionMessage({
          type: 'error',
          text: res.message || 'Invalid invite code.',
        })
      }
    })
  }

  return (
    <article
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 15px rgba(0,0,0,0.04)',
        padding: '1.75rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Left accent bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          bottom: 0,
          width: '6px',
          backgroundColor: hasAccess ? '#0f5132' : isPrivate ? '#dc2626' : '#0f5132',
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span
            style={{
              backgroundColor: hasAccess ? '#0f5132' : '#475569',
              color: '#ffffff',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.25rem 0.65rem',
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#064e3b', display: 'inline-block' }} />
            Virtual Classroom
          </span>

          <span style={{ backgroundColor: '#f1f5f9', color: '#334155', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
            {session.courseCode || 'QMS'}
          </span>

          {isPrivate ? (
            <span
              style={{
                backgroundColor: hasAccess ? '#ecfdf5' : '#fef2f2',
                color: hasAccess ? '#065f46' : '#991b1b',
                fontSize: '0.75rem',
                fontWeight: 800,
                padding: '0.25rem 0.65rem',
                borderRadius: '6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              {hasAccess ? 'Private (Approved)' : 'Private Session'}
            </span>
          ) : (
            <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
              Public Access
            </span>
          )}

          <span style={{
            backgroundColor: session.status === 'LIVE' ? '#fff0ee' : session.status === 'COMPLETED' ? '#eaf5ee' : '#f8fafc',
            color: session.status === 'LIVE' ? '#a32c20' : session.status === 'COMPLETED' ? '#176341' : '#64748b',
            fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px', border: '1px solid #e2e8f0'
          }}>
            {session.status === 'LIVE' ? 'Live now' : session.status === 'COMPLETED' ? 'Completed' : session.status === 'CANCELLED' ? 'Cancelled' : 'Scheduled'}
          </span>
        </div>

        <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
          WAT (West Africa Time)
        </div>
      </div>

      <div>
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f5132', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>
          Course: {session.courseTitle}
        </div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem', lineHeight: 1.3 }}>
          {session.title}
        </h3>
        {session.summary && (
          <p style={{ color: '#475569', fontSize: '0.92rem', margin: 0, lineHeight: 1.6 }}>
            {session.summary}
          </p>
        )}
      </div>

      {/* Metadata Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #edf2f7' }}>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Date &amp; Time</div>
          <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>{dateStr} at {timeStr}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Trainer / Lead</div>
          <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>{session.organizerName || 'QMS Lead Trainer'}</div>
        </div>
        {session.maxParticipants && (
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Participant Capacity</div>
            <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>Limit: {session.maxParticipants} seats</div>
          </div>
        )}
        {isAdminOrSupervisor && session.inviteCode && (
          <div>
            <div style={{ fontSize: '0.75rem', color: '#b91c1c', fontWeight: 700 }}>Admin Invite Code</div>
            <div style={{ fontSize: '0.9rem', color: '#991b1b', fontWeight: 800, fontFamily: 'monospace' }}>{session.inviteCode}</div>
          </div>
        )}
      </div>

      {actionMessage && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            fontSize: '0.88rem',
            fontWeight: 600,
            background: actionMessage.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: actionMessage.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${actionMessage.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          {actionMessage.text}
        </div>
      )}

      {/* ── ACTION FOOTER ── */}
      <div style={{ paddingTop: '0.5rem' }}>
        {hasAccess ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <Link
              href={`/dashboard/live/${session.id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.85rem 1.6rem',
                borderRadius: '8px',
                backgroundColor: '#0f5132',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.95rem',
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(15, 81, 50, 0.25)',
              }}
            >
              {session.status === 'LIVE' ? 'Join live room' : 'Open session page'}
            </Link>

            <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
              Opens interactive video, live Q&amp;A chat, and attendance verification
            </span>
          </div>
        ) : isPrivate ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ fontWeight: 800, color: '#991b1b', fontSize: '0.9rem' }}>
                  Private Training Session
                </div>
                <div style={{ color: '#7f1d1d', fontSize: '0.82rem', marginTop: '0.15rem' }}>
                  This session is restricted to invited officers. You can request access from the coordinator or enter an invite code.
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {requestStatus === 'REQUESTED' ? (
                  <div
                    style={{
                      padding: '0.65rem 1.25rem',
                      borderRadius: '8px',
                      backgroundColor: '#fef3c7',
                      color: '#92400e',
                      border: '1px solid #fde68a',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    Access Requested (Pending Approval)
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleRequestAccess}
                    style={{
                      padding: '0.75rem 1.4rem',
                      borderRadius: '8px',
                      backgroundColor: '#0f5132',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      border: 'none',
                      cursor: isPending ? 'not-allowed' : 'pointer',
                      boxShadow: '0 2px 8px rgba(15, 81, 50, 0.2)',
                    }}
                  >
                    {isPending ? 'Submitting...' : 'Request Access'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowCodeInput(!showCodeInput)}
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer',
                  }}
                >
                  {showCodeInput ? 'Cancel Code' : 'Enter Invite Code'}
                </button>
              </div>
            </div>

            {/* Expandable Invite Code Form */}
            {showCodeInput && (
              <form
                action={handleUnlockWithCode}
                style={{
                  display: 'flex',
                  gap: '0.5rem',
                  alignItems: 'center',
                  backgroundColor: '#f8fafc',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  flexWrap: 'wrap',
                }}
              >
                <input
                  name="inviteCode"
                  placeholder="e.g. NAF-PRIV-XXXXXX"
                  required
                  style={{
                    flex: 1,
                    minWidth: '220px',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                />
                <button
                  type="submit"
                  disabled={isPending}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '6px',
                    backgroundColor: '#0f5132',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    border: 'none',
                    cursor: isPending ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isPending ? 'Verifying...' : 'Unlock Classroom'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link
                href={`/dashboard/live/${session.id}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.85rem 1.6rem',
                  borderRadius: '8px',
                  backgroundColor: '#0f5132',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                }}
              >
                Enter Live Classroom
              </Link>

              {isAdminOrSupervisor && (
                <button
                  type="button"
                  disabled={isPending || isStarting}
                  onClick={handleStartMeeting}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.85rem 1.4rem',
                    borderRadius: '8px',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    border: 'none',
                    cursor: isPending || isStarting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 8px rgba(220,38,38,0.25)',
                  }}
                >
                  {isStarting ? 'Opening session…' : 'Start session'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
