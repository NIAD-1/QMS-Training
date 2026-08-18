'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { updateWatchProgressAction, markLessonProgressAction } from '@/modules/learning/actions'
import { formatM365Url } from '@/lib/m365-urls'

type Props = {
  courseId: string
  lessonId: string
  moduleId: string
  streamEmbedUrl: string | null
  streamVideoUrl: string | null
  title: string
  description: string | null
  durationMinutes: number | null
  currentStatus: string
  onClose: () => void
  onNext?: () => void
  onPrev?: () => void
}

export function VideoPlayer({
  courseId,
  lessonId,
  streamEmbedUrl,
  streamVideoUrl,
  title,
  description,
  durationMinutes,
  currentStatus,
  onClose,
  onNext,
  onPrev,
}: Props) {
  const [watchTime, setWatchTime] = useState(0)
  const [isCompleted, setIsCompleted] = useState(currentStatus === 'COMPLETED')
  const [completing, setCompleting] = useState(false)
  const [iframeError, setIframeError] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval>>(null)
  const progressRef = useRef(0)

  const minWatchSeconds = durationMinutes
    ? Math.min(durationMinutes * 60 * 0.8, durationMinutes * 60)
    : 30

  const canMarkComplete = isCompleted || watchTime >= minWatchSeconds

  useEffect(() => {
    if (isCompleted) return

    intervalRef.current = setInterval(() => {
      setWatchTime((prev) => {
        const next = prev + 1
        progressRef.current = next
        return next
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isCompleted])

  useEffect(() => {
    if (isCompleted) return

    const saveInterval = setInterval(() => {
      if (progressRef.current > 0) {
        updateWatchProgressAction(lessonId, courseId, progressRef.current)
      }
    }, 15000)

    return () => clearInterval(saveInterval)
  }, [lessonId, courseId, isCompleted])

  const handleComplete = useCallback(async () => {
    setCompleting(true)
    try {
      await markLessonProgressAction(courseId, lessonId, 'COMPLETED', watchTime)
      setIsCompleted(true)
    } finally {
      setCompleting(false)
    }
  }, [courseId, lessonId, watchTime])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const rawUrl = streamEmbedUrl || streamVideoUrl
  const urlInfo = formatM365Url(rawUrl, title)

  return (
    <div className="video-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="video-modal">
        <div className="video-modal-header">
          <div>
            <p className="eyebrow">Lesson Player</p>
            <h3>{title}</h3>
          </div>
          <button type="button" onClick={onClose} className="button-secondary" style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem' }}>
            Close
          </button>
        </div>

        <div className="stream-stage">
          {urlInfo.embedUrl && !iframeError ? (
            <div style={{ width: '100%', height: '100%', position: 'relative' }}>
              <iframe
                className="stream-frame"
                src={urlInfo.embedUrl}
                title={title}
                allow="autoplay; fullscreen"
                allowFullScreen
                referrerPolicy="no-referrer"
                onError={() => setIframeError(true)}
              />
              <div style={{
                position: 'absolute',
                top: '0.5rem',
                right: '0.5rem',
                zIndex: 10,
              }}>
                <a
                  href={urlInfo.directLink}
                  target="_blank"
                  rel="noreferrer"
                  className="button-secondary"
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.25rem 0.6rem',
                    background: 'rgba(255,255,255,0.9)',
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  Open in Stream ↗
                </a>
              </div>
            </div>
          ) : (
            <div className="stream-placeholder" style={{ padding: '2rem', textAlign: 'center' }}>
              <span className="panel-label">Microsoft Stream</span>
              <h4>{urlInfo.directLink !== '#' ? 'Stream Video Playback' : 'Video Not Configured'}</h4>
              <p style={{ maxWidth: '500px', margin: '0.5rem auto 1.5rem', fontSize: '0.9rem', color: '#64748b' }}>
                {urlInfo.directLink !== '#'
                  ? 'If in-app video framing is restricted by your organization security policy, click below to open the video in Microsoft Stream.'
                  : 'A Microsoft Stream video link has not been added to this lesson yet.'}
              </p>

              {urlInfo.directLink !== '#' && (
                <a
                  href={urlInfo.directLink}
                  target="_blank"
                  rel="noreferrer"
                  className="button-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.5rem' }}
                >
                  <span>Launch Microsoft Stream</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                </a>
              )}
            </div>
          )}
        </div>

        <div style={{
          background: 'rgba(15, 77, 117, 0.08)',
          borderLeft: '4px solid var(--brand-blue-500)',
          padding: '0.6rem 1rem',
          fontSize: '0.8rem',
          color: '#334155',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
          <span><strong>Fast-Forward Protection Active:</strong> Fast-forwarding the video progress bar will not unlock completion. You must watch the required time for completion to register.</span>
        </div>

        <div className="video-modal-footer">
          <div className="video-controls-left">
            {onPrev && (
              <button type="button" onClick={onPrev} className="button-secondary" style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                ← Previous
              </button>
            )}
            {onNext && (
              <button type="button" onClick={onNext} className="button-secondary" style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                Next →
              </button>
            )}
          </div>

          <div className="video-controls-center">
            <span className="stage-meta">
              Watch time: {formatTime(watchTime)}
              {durationMinutes && ` / ${durationMinutes} min`}
            </span>
          </div>

          <div className="video-controls-right">
            {isCompleted ? (
              <span className="status-pill" data-tone="success">Completed</span>
            ) : (
              <button
                type="button"
                onClick={handleComplete}
                disabled={!canMarkComplete || completing}
                className="button-primary"
                style={{ minHeight: '2.4rem', padding: '0.4rem 1rem', fontSize: '0.85rem', opacity: canMarkComplete ? 1 : 0.5 }}
                title={!canMarkComplete ? `Watch at least ${Math.ceil(minWatchSeconds / 60)} minutes to complete` : undefined}
              >
                {completing ? 'Saving…' : canMarkComplete ? 'Mark Complete' : `Watch ${Math.ceil((minWatchSeconds - watchTime) / 60)} more min`}
              </button>
            )}
          </div>
        </div>

        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.75rem 1.25rem',
          background: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>Lesson Resources & Downloads:</span>
          {rawUrl && (
            <a
              href={urlInfo.directLink}
              target="_blank"
              rel="noreferrer"
              download
              className="button-secondary"
              style={{ fontSize: '0.8rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              <span>Download Video File (.mp4)</span>
            </a>
          )}
          {urlInfo.directLink && (
            <a
              href={urlInfo.directLink}
              target="_blank"
              rel="noreferrer"
              className="button-secondary"
              style={{ fontSize: '0.8rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              <span>Download Subtitles / Transcript</span>
            </a>
          )}
        </div>

        {description && (
          <div className="video-description">
            <p className="panel-copy">{description}</p>
          </div>
        )}
      </div>
    </div>
  )
}
