'use client'

import { useState, useTransition, useRef } from 'react'
import Link from 'next/link'
import type { TrainingSessionDetail, TrainingSessionComment } from '@/modules/live-training/types'
import {
  postSessionCommentAction,
  submitSessionAttendanceAction,
  submitTrainerEvaluationAction,
  unlockPrivateSessionAction,
  registerForTrainingSessionAction,
  startLiveSessionAndNotifyAction,
} from '@/modules/live-training/actions'

type Props = {
  session: TrainingSessionDetail
  currentUserId: string
  currentUserName: string
  currentUserRole: string
  currentUserDept: string | null
  postTestPending?: boolean
  onNavigateToPostTest?: () => void
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

// Converts standard YouTube or Vimeo URLs to safe embed URLs
function getSafeEmbedUrl(url: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()

  // YouTube standard watch URL: youtube.com/watch?v=ID or youtu.be/ID
  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&modestbranding=1&rel=0`
  }

  // Vimeo standard URL: vimeo.com/ID
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?([0-9]+)/)
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`
  }

  // If already an embed URL (including Microsoft Stream or Jitsi)
  return trimmed
}

// Configures and optimizes embedded Jitsi Meet (NAFDAC RTC) rooms
function buildJitsiEmbedUrl(rawUrl: string, displayName: string): string {
  if (!rawUrl) return ''
  const [base, hash] = rawUrl.split('#')
  const existingParams = hash ? hash.split('&') : []

  const defaultParams = [
    `userInfo.displayName="${encodeURIComponent(displayName || 'NAFDAC Officer')}"`,
    'config.prejoinPageEnabled=false',
    'config.startWithAudioMuted=true',
    'config.startWithVideoMuted=false',
    'config.disableDeepLinking=true',
    'config.requireDisplayName=false',
    'interfaceConfig.SHOW_JITSI_WATERMARK=false',
    'interfaceConfig.SHOW_WATERMARK_FOR_GUESTS=false',
    'interfaceConfig.APP_NAME="NAFDAC QMS Live Classroom"',
  ]

  const existingKeys = new Set(existingParams.map((p) => p.split('=')[0]))
  const finalParams = [
    ...defaultParams.filter((p) => !existingKeys.has(p.split('=')[0])),
    ...existingParams,
  ]

  return `${base}#${finalParams.join('&')}`
}

export function LiveClassroomView({
  session,
  currentUserId,
  currentUserName,
  currentUserRole,
  currentUserDept,
  postTestPending = false,
  onNavigateToPostTest,
}: Props) {
  const [comments, setComments] = useState<TrainingSessionComment[]>(session.comments)
  const [hasAttended, setHasAttended] = useState(Boolean(session.attendance))
  const [isRegistered, setIsRegistered] = useState(Boolean(session.registration))
  const [hasEvaluation, setHasEvaluation] = useState(Boolean(session.evaluation))
  const [activeTab, setActiveTab] = useState<'chat' | 'attendance' | 'info'>('chat')
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isStartingLive, setIsStartingLive] = useState(false)
  const [isPending, startTransition] = useTransition()

  const commentInputRef = useRef<HTMLInputElement>(null)
  const attendanceInputRef = useRef<HTMLInputElement>(null)

  // Private access lock screen
  if (!session.hasAccess) {
    return (
      <div style={{ maxWidth: '640px', margin: '4rem auto', padding: '2.5rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 8px 30px rgba(0,0,0,0.06)', textAlign: 'center' }}>
        <span style={{ background: '#fef2f2', color: '#991b1b', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Private Live Session
        </span>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
          {session.title}
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          This QMS training classroom is restricted to authorized officers. Please enter the Invite Code sent to your official NAFDAC email to unlock access.
        </p>

        {actionMessage && (
          <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.88rem', fontWeight: 600, background: actionMessage.type === 'success' ? '#ecfdf5' : '#fef2f2', color: actionMessage.type === 'success' ? '#065f46' : '#991b1b' }}>
            {actionMessage.text}
          </div>
        )}

        <form
          action={(formData) => {
            setActionMessage(null)
            startTransition(async () => {
              const res = await unlockPrivateSessionAction(session.id, formData)
              if (!res.success) {
                setActionMessage({ type: 'error', text: res.message || 'Invalid invite code.' })
              }
            })
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '360px', margin: '0 auto' }}
        >
          <input
            name="inviteCode"
            placeholder="e.g. NAF-PRIV-XXXXXX"
            required
            style={{ padding: '0.85rem 1rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '1rem', textAlign: 'center', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}
          />
          <button
            type="submit"
            disabled={isPending}
            style={{ padding: '0.85rem 1.5rem', borderRadius: '8px', background: '#0f5132', color: '#fff', fontWeight: 700, border: 'none', cursor: isPending ? 'not-allowed' : 'pointer', fontSize: '0.95rem' }}
          >
            {isPending ? 'Verifying...' : 'Unlock Classroom'}
          </button>
        </form>

        <div style={{ marginTop: '2rem' }}>
          <Link href="/dashboard/live" style={{ color: '#64748b', fontSize: '0.85rem', textDecoration: 'none', fontWeight: 600 }}>
            ← Back to Live Training Hub
          </Link>
        </div>
      </div>
    )
  }

  // Comment submission
  function handleCommentSubmit(formData: FormData) {
    const text = (formData.get('content') as string)?.trim()
    if (!text) return

    // Optimistic append
    const tempId = `temp-${Date.now()}`
    const newComment: TrainingSessionComment = {
      id: tempId,
      sessionId: session.id,
      userId: currentUserId,
      authorName: currentUserName,
      authorRole: currentUserRole,
      authorDept: currentUserDept,
      content: text,
      createdAt: new Date().toISOString(),
    }
    setComments((prev) => [...prev, newComment])
    if (commentInputRef.current) commentInputRef.current.value = ''

    startTransition(async () => {
      await postSessionCommentAction(session.id, formData)
    })
  }

  // Attendance submission
  function handleAttendanceSubmit(formData: FormData) {
    setActionMessage(null)
    startTransition(async () => {
      const res = await submitSessionAttendanceAction(session.id, session.courseId, formData)
      if (res.success) {
        setHasAttended(true)
        setActionMessage({ type: 'success', text: 'Attendance verified and recorded in compliance audit log.' })
        if (attendanceInputRef.current) attendanceInputRef.current.value = ''
      } else {
        setActionMessage({ type: 'error', text: res.message || 'Incorrect attendance code.' })
      }
    })
  }

  // Evaluation submission
  function handleEvaluationSubmit(formData: FormData) {
    setActionMessage(null)
    startTransition(async () => {
      const res = await submitTrainerEvaluationAction(session.id, session.courseId, formData)
      if (res.success) {
        setHasEvaluation(true)
        setActionMessage({ type: 'success', text: 'Evaluation submitted successfully.' })
      } else {
        setActionMessage({ type: 'error', text: res.message || 'Please complete all ratings.' })
      }
    })
  }

  // Registration handler
  function handleRegister() {
    setActionMessage(null)
    startTransition(async () => {
      const res = await registerForTrainingSessionAction(session.id, session.courseId)
      if (res.success) {
        setIsRegistered(true)
        setActionMessage({ type: 'success', text: 'Registered successfully!' })
      } else {
        setActionMessage({ type: 'error', text: res.message || 'Unable to register.' })
      }
    })
  }

  const isHost = currentUserRole === 'ADMIN' || currentUserRole === 'SUPERVISOR' || session.createdById === currentUserId

  function handleStartMeeting() {
    setActionMessage(null)
    setIsStartingLive(true)
    startTransition(async () => {
      try {
        const res = await startLiveSessionAndNotifyAction(session.id)
        if (res.success) {
          setActionMessage({
            type: 'success',
            text: res.message || 'Meeting started! Live alert notifications dispatched to registered officers.',
          })
        } else {
          setActionMessage({ type: 'error', text: res.message || 'Failed to start live session.' })
        }
      } catch (err: any) {
        setActionMessage({ type: 'error', text: err?.message || 'Error launching session.' })
      } finally {
        setIsStartingLive(false)
      }
    })
  }

  function handleCopyAttendanceCode() {
    if (!session.attendanceCode) return
    navigator.clipboard.writeText(session.attendanceCode)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2500)
  }

  function handleCopyMeetingLink() {
    const url = typeof window !== 'undefined' ? window.location.href : `/dashboard/live/${session.id}`
    navigator.clipboard.writeText(url)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
  }

  const isCompleted = session.status === 'COMPLETED'
  const isCancelled = session.status === 'CANCELLED'

  // Video embed determination
  const liveStreamEmbed = getSafeEmbedUrl(session.liveStreamUrl)
  const recordingEmbed = getSafeEmbedUrl(session.recordingEmbedUrl || session.recordingUrl)
  const isTeamsUrl = Boolean(
    (session.teamsJoinUrl && session.teamsJoinUrl.includes('teams.microsoft.com')) ||
    (session.joinUrl && session.joinUrl.includes('teams.microsoft.com'))
  )
  const jitsiUrl = !isTeamsUrl ? (session.joinUrl || session.teamsJoinUrl) : null

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '1.5rem', fontFamily: 'inherit' }}>
      {/* Host Session Controls */}
      {isHost && (
        <div style={{
          background: '#064e3b',
          borderRadius: '14px',
          padding: '1.1rem 1.4rem',
          marginBottom: '1.25rem',
          color: '#ffffff',
          boxShadow: '0 4px 14px rgba(6, 78, 59, 0.15)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          border: '1px solid #059669',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1rem', letterSpacing: '0.01em' }}>
                Host Session Controls
              </strong>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '0.2rem 0.6rem',
                borderRadius: '6px',
                background: '#10b981',
                color: '#022c22',
              }}>
                Role: {currentUserRole}
              </span>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.2rem 0.6rem',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.15)',
                color: '#e2e8f0',
              }}>
                {session.registrationCount ?? 0} Registered Attendees
              </span>
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: '#a7f3d0' }}>
              Start the session to notify registered attendees, or share the official attendance code below with participants.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            {session.attendanceCode && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
              }}>
                <span style={{ color: '#d1fae5', fontSize: '0.78rem' }}>Attendance PIN:</span>
                <code style={{ fontWeight: 800, color: '#fef08a', fontSize: '0.95rem' }}>{session.attendanceCode}</code>
                <button
                  type="button"
                  onClick={handleCopyAttendanceCode}
                  style={{
                    background: copiedCode ? '#059669' : '#ffffff',
                    color: copiedCode ? '#ffffff' : '#0f172a',
                    border: 'none',
                    borderRadius: '5px',
                    padding: '0.25rem 0.55rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyMeetingLink}
              style={{
                background: copiedLink ? '#059669' : 'rgba(255,255,255,0.15)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '8px',
                padding: '0.5rem 0.85rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {copiedLink ? 'Link Copied' : 'Copy Join Link'}
            </button>

            {!isCompleted && (
              <button
                type="button"
                onClick={handleStartMeeting}
                disabled={isStartingLive}
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.55rem 1.15rem',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: isStartingLive ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                {isStartingLive ? 'Notifying Attendees...' : 'Start Session as Host'}
              </button>
            )}
          </div>
        </div>
      )}
      {/* Top Breadcrumb & Status Topbar */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <Link href="/dashboard/live" style={{ color: '#0f5132', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
            ← Live Training Sessions
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.75rem', fontWeight: 800, padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
              {session.courseCode}
            </span>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {session.title}
            </h1>
            {session.visibility === 'PRIVATE' && (
              <span style={{ background: '#fef2f2', color: '#991b1b', fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                Private Session
              </span>
            )}
            <span style={{
              background: isCompleted ? '#ecfdf5' : isCancelled ? '#fef2f2' : '#eff6ff',
              color: isCompleted ? '#065f46' : isCancelled ? '#991b1b' : '#1e40af',
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '0.2rem 0.55rem',
              borderRadius: '6px',
            }}>
              {isCompleted ? 'Replay Available' : isCancelled ? 'Cancelled' : 'Live Classroom'}
            </span>
          </div>
        </div>

        {/* Action button in header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {hasAttended && (
            <span style={{ background: '#ecfdf5', color: '#065f46', fontSize: '0.82rem', fontWeight: 800, padding: '0.4rem 0.8rem', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
              Attendance Verified
            </span>
          )}
          {!isRegistered && !isCompleted && (
            <button
              type="button"
              onClick={handleRegister}
              disabled={isPending}
              style={{ padding: '0.5rem 1rem', background: '#0f5132', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
            >
              {isPending ? 'Registering...' : 'Register for Session'}
            </button>
          )}
        </div>
      </header>

      {/* Main Grid: Video Stage (70%) + Interactive Drawer (30%) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: '1.5rem', alignItems: 'start' }}>
        {/* LEFT COLUMN: THE VIDEO STAGE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            background: '#0f172a',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
            border: '1px solid #1e293b',
          }}>
            {/* 1. COMPLETED SESSION: SHOW RECORDING PLAYER */}
            {isCompleted && recordingEmbed ? (
              <iframe
                src={recordingEmbed}
                title="Session Recording"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            ) : isCompleted ? (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', padding: '2rem', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: 700 }}>Session Completed</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: '420px', margin: 0 }}>
                  The live session has ended. The verified recording will be available here once processed by the instructor.
                </p>
              </div>
            ) : liveStreamEmbed ? (
              /* Live Stream Broadcast */
              <iframe
                src={liveStreamEmbed}
                title="Live Stream Broadcast"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            ) : isTeamsUrl ? (
              /* Dedicated Microsoft Teams Launch Panel */
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  padding: '2.5rem',
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '16px',
                    backgroundColor: '#464eb8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '1.8rem',
                    fontWeight: 900,
                    marginBottom: '1.25rem',
                    boxShadow: '0 4px 12px rgba(70, 78, 184, 0.35)',
                  }}
                >
                  T
                </div>
                <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: 800, fontSize: '1.35rem', color: '#ffffff' }}>
                  Microsoft Teams Classroom
                </h3>
                <p style={{ color: '#94a3b8', fontSize: '0.92rem', maxWidth: '480px', margin: '0 0 1.5rem 0', lineHeight: 1.55 }}>
                  This training masterclass is hosted in Microsoft Teams. Click below to launch Teams. Keep this academy window open to verify your attendance code and complete your session evaluation.
                </p>
                <a
                  href={session.teamsJoinUrl || session.joinUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    backgroundColor: '#464eb8',
                    color: '#ffffff',
                    fontWeight: 700,
                    padding: '0.85rem 1.75rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.95rem',
                    boxShadow: '0 4px 14px rgba(70, 78, 184, 0.4)',
                  }}
                >
                  Launch Microsoft Teams Meeting
                </a>
              </div>
            ) : jitsiUrl ? (
              /* Interactive NAFDAC RTC / Jitsi Meet Room */
              <iframe
                src={buildJitsiEmbedUrl(jitsiUrl, currentUserName)}
                title="NAFDAC RTC Virtual Classroom"
                allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
                style={{ width: '100%', height: '100%', border: 'none' }}
              />
            ) : (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', padding: '2rem', textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: 700 }}>Classroom Scheduled</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: '420px', margin: 0 }}>
                  Starts on {formatDate(session.startsAt)}. Join link will activate automatically.
                </p>
              </div>
            )}
          </div>

          {/* Under-Player Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.75rem 1rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                Trainer: <strong style={{ color: '#0f172a' }}>{session.organizerName || 'QMS Lead Officer'}</strong>
              </span>
              <span style={{ color: '#cbd5e1' }}>•</span>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                Date: <strong style={{ color: '#0f172a' }}>{formatDate(session.startsAt)}</strong>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {onNavigateToPostTest && (
                <button
                  type="button"
                  onClick={onNavigateToPostTest}
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    color: '#ffffff',
                    backgroundColor: '#0f5132',
                    border: 'none',
                    padding: '0.45rem 0.95rem',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 2px 6px rgba(15,81,50,0.2)',
                  }}
                >
                  Conclude &amp; Take Post-Test (5 min) →
                </button>
              )}
              {jitsiUrl && (
                <a
                  href={jitsiUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f5132', textDecoration: 'none', background: '#ecfdf5', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid #a7f3d0' }}
                >
                  Open in Full Tab
                </a>
              )}
              {isTeamsUrl && (
                <a
                  href={session.teamsJoinUrl || session.joinUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '0.8rem', fontWeight: 700, color: '#464eb8', textDecoration: 'none', background: '#eef2ff', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid #c7d2fe' }}
                >
                  Open Teams Link
                </a>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: INTERACTIVE DRAWER (CHAT / ATTENDANCE / EVALUATION) */}
        <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', height: '620px', overflow: 'hidden' }}>
          {/* Drawer Tab Headers */}
          <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              style={{
                flex: 1,
                padding: '0.75rem 0.5rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                borderBottom: activeTab === 'chat' ? '2px solid #0f5132' : '2px solid transparent',
                background: 'none',
                color: activeTab === 'chat' ? '#0f5132' : '#64748b',
                cursor: 'pointer',
              }}
            >
              Q&amp;A &amp; Discussion ({comments.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('attendance')}
              style={{
                flex: 1,
                padding: '0.75rem 0.5rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                borderBottom: activeTab === 'attendance' ? '2px solid #0f5132' : '2px solid transparent',
                background: 'none',
                color: activeTab === 'attendance' ? '#0f5132' : '#64748b',
                cursor: 'pointer',
              }}
            >
              Attendance {hasAttended ? '(Verified)' : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              style={{
                flex: 1,
                padding: '0.75rem 0.5rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                borderBottom: activeTab === 'info' ? '2px solid #0f5132' : '2px solid transparent',
                background: 'none',
                color: activeTab === 'info' ? '#0f5132' : '#64748b',
                cursor: 'pointer',
              }}
            >
              Session Details
            </button>
          </div>

          {/* Alert Message Box */}
          {actionMessage && (
            <div style={{ padding: '0.6rem 1rem', fontSize: '0.82rem', fontWeight: 600, background: actionMessage.type === 'success' ? '#ecfdf5' : '#fef2f2', color: actionMessage.type === 'success' ? '#065f46' : '#991b1b', borderBottom: '1px solid #e2e8f0' }}>
              {actionMessage.text}
            </div>
          )}

          {/* TAB 1: PERSISTENT MEETING CHAT & Q&A */}
          {activeTab === 'chat' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
              {/* Message List */}
              <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {comments.length === 0 ? (
                  <div style={{ margin: 'auto', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                    No comments yet.<br />Ask a question or post a discussion note!
                  </div>
                ) : (
                  comments.map((c) => {
                    const isMe = c.userId === currentUserId
                    return (
                      <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', color: '#64748b' }}>
                          <strong style={{ color: isMe ? '#0f5132' : '#0f172a' }}>{c.authorName}</strong>
                          {c.authorDept && <span>({c.authorDept})</span>}
                          <span>{formatTime(c.createdAt)}</span>
                        </div>
                        <div style={{
                          padding: '0.6rem 0.85rem',
                          borderRadius: '12px',
                          fontSize: '0.88rem',
                          lineHeight: 1.4,
                          maxWidth: '85%',
                          background: isMe ? '#0f5132' : '#f1f5f9',
                          color: isMe ? '#ffffff' : '#0f172a',
                          borderBottomRightRadius: isMe ? '2px' : '12px',
                          borderBottomLeftRadius: isMe ? '12px' : '2px',
                        }}>
                          {c.content}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Message Input Box */}
              <form action={handleCommentSubmit} style={{ padding: '0.75rem', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '0.5rem', background: '#f8fafc' }}>
                <input
                  ref={commentInputRef}
                  name="content"
                  placeholder="Ask a question or comment..."
                  required
                  style={{ flex: 1, padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
                <button
                  type="submit"
                  disabled={isPending}
                  style={{ padding: '0.6rem 1rem', background: '#0f5132', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Send
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: ATTENDANCE & TRAINER EVALUATION */}
          {activeTab === 'attendance' && (
            <div style={{ flex: 1, padding: '1.25rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Attendance Verification Section */}
              <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 0.4rem', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                  ISO 9001 Attendance Verification
                </h4>
                <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#64748b', lineHeight: 1.5 }}>
                  Enter the attendance code announced by the trainer during the session (or your private invite code) to record compliance.
                </p>

                {postTestPending ? (
                  <div style={{ padding: '1rem', background: '#fefce8', borderRadius: '8px', border: '1px solid #fef08a', textAlign: 'center' }}>
                    <div style={{ color: '#854d0e', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.35rem' }}>
                      Post-Test Required
                    </div>
                    <p style={{ color: '#a16207', fontSize: '0.82rem', margin: '0 0 0.85rem', lineHeight: 1.5 }}>
                      Attendance verification unlocks after you complete the 5-minute Post-Test evaluation.
                    </p>
                    {onNavigateToPostTest && (
                      <button
                        type="button"
                        onClick={onNavigateToPostTest}
                        style={{
                          backgroundColor: '#0f5132',
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          padding: '0.55rem 1rem',
                          borderRadius: '6px',
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        Take 5-Minute Post-Test →
                      </button>
                    )}
                  </div>
                ) : hasAttended ? (
                  <div style={{ padding: '0.75rem', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0', textAlign: 'center' }}>
                    <div style={{ color: '#065f46', fontWeight: 800, fontSize: '0.95rem' }}>Attendance Recorded</div>
                    <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '0.2rem' }}>
                      Timestamped and logged in your official NAFDAC training record.
                    </div>
                  </div>
                ) : (
                  <form action={handleAttendanceSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <input
                      ref={attendanceInputRef}
                      name="attendanceCode"
                      placeholder="e.g. QMS-2026 or Invite Code"
                      required
                      style={{ padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.95rem', fontWeight: 700, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    />
                    <button
                      type="submit"
                      disabled={isPending}
                      style={{ padding: '0.7rem 1rem', background: '#0f5132', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}
                    >
                      {isPending ? 'Verifying...' : 'Sign Attendance'}
                    </button>
                  </form>
                )}
              </div>

              {/* Trainer Evaluation (Rating) */}
              <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 0.4rem', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                  Post-Session Evaluation
                </h4>
                {hasEvaluation ? (
                  <div style={{ padding: '0.6rem', background: '#ecfdf5', borderRadius: '8px', color: '#065f46', fontSize: '0.82rem', fontWeight: 700, textAlign: 'center' }}>
                    Evaluation submitted. Thank you!
                  </div>
                ) : (
                  <form action={handleEvaluationSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>
                        Content Quality (1 to 5)
                      </label>
                      <select name="contentRating" defaultValue="5" style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff' }}>
                        <option value="5">5 - Excellent</option>
                        <option value="4">4 - Good</option>
                        <option value="3">3 - Average</option>
                        <option value="2">2 - Poor</option>
                        <option value="1">1 - Unsatisfactory</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>
                        Trainer Delivery (1 to 5)
                      </label>
                      <select name="trainerRating" defaultValue="5" style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff' }}>
                        <option value="5">5 - Highly Engaging</option>
                        <option value="4">4 - Good</option>
                        <option value="3">3 - Satisfactory</option>
                        <option value="2">2 - Weak</option>
                        <option value="1">1 - Ineffective</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.2rem' }}>
                        Practical Usefulness on the Job
                      </label>
                      <select name="usefulnessRating" defaultValue="5" style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#fff' }}>
                        <option value="5">5 - Directly Applicable</option>
                        <option value="4">4 - Helpful</option>
                        <option value="3">3 - Somewhat Useful</option>
                        <option value="2">2 - Not Very Relevant</option>
                        <option value="1">1 - Not Applicable</option>
                      </select>
                    </div>

                    <div>
                      <textarea
                        name="comments"
                        rows={2}
                        placeholder="Optional feedback or questions for the instructor..."
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isPending}
                      style={{ padding: '0.65rem 1rem', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                    >
                      Submit Feedback
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SESSION DETAILS & MATERIALS */}
          {activeTab === 'info' && (
            <div style={{ flex: 1, padding: '1.25rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h4 style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                  Course
                </h4>
                <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>
                  {session.courseCode}: {session.courseTitle}
                </p>
              </div>

              {session.summary && (
                <div>
                  <h4 style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                    Objectives &amp; Agenda
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                    {session.summary}
                  </p>
                </div>
              )}

              <div>
                <h4 style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                  Session Schedule
                </h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#0f172a' }}>
                  Starts: <strong>{formatDate(session.startsAt)}</strong> ({session.timezone})
                </p>
              </div>

              {session.maxParticipants && (
                <div>
                  <h4 style={{ margin: '0 0 0.3rem', fontSize: '0.85rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                    Participant Capacity
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#0f172a' }}>
                    {session.registrationCount} / {session.maxParticipants} registered
                  </p>
                </div>
              )}

              <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                <Link
                  href={`/courses/${encodeURIComponent(session.courseCode)}`}
                  style={{ display: 'block', textAlign: 'center', padding: '0.65rem 1rem', background: '#f1f5f9', color: '#0f172a', fontWeight: 700, borderRadius: '8px', textDecoration: 'none', fontSize: '0.85rem' }}
                >
                  View Full Course Page
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
