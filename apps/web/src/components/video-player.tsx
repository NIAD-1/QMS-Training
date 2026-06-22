'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { updateWatchProgressAction, markLessonProgressAction } from '@/modules/learning/actions'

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
  const intervalRef = useRef<ReturnType<typeof setInterval>>(null)
  const progressRef = useRef(0)

  // Minimum watch time: 80% of lesson duration or 30 seconds, whichever is less
  const minWatchSeconds = durationMinutes
    ? Math.min(durationMinutes * 60 * 0.8, durationMinutes * 60)
    : 30

  const canMarkComplete = isCompleted || watchTime >= minWatchSeconds

  // Track watch time while the player is open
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

  // Debounced progress save every 15 seconds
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

  const embedUrl = streamEmbedUrl || streamVideoUrl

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
          {embedUrl ? (
            <iframe
              className="stream-frame"
              src={embedUrl}
              title={title}
              allow="autoplay; fullscreen"
              allowFullScreen
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="stream-placeholder">
              <span className="panel-label">Microsoft Stream</span>
              <h4>Video not configured</h4>
              <p>A Microsoft Stream video link has not been added to this lesson yet.</p>
            </div>
          )}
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

        {description && (
          <div className="video-description">
            <p className="panel-copy">{description}</p>
          </div>
        )}
      </div>
    </div>
  )
}
