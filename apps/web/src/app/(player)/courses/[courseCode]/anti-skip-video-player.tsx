'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { formatM365Url } from '@/lib/m365-urls'

type Props = {
  videoUrl: string
  title: string
  durationMinutes: number | null
  initialWatchedSeconds?: number
  lessonId?: string
  isAlreadyComplete: boolean
  isPreviewMode?: boolean
  onProgress?: (secondsWatched: number, actualDurationSecs?: number) => void
  onComplete: () => void
  onDurationDetected?: (durationSeconds: number) => void
}

function getYouTubeId(url: string): string | null {
  if (!url) return null
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  const match = url.match(regExp)
  return match && match[2].length === 11 ? match[2] : null
}

function isDirectVideo(url: string): boolean {
  if (!url) return false
  const lower = url.toLowerCase()
  return (
    lower.endsWith('.mp4') ||
    lower.endsWith('.webm') ||
    lower.endsWith('.ogg') ||
    lower.endsWith('.mov') ||
    lower.endsWith('.m4v') ||
    lower.includes('.mp4?') ||
    lower.includes('/uploads/videos/') ||
    lower.includes('firebasestorage.googleapis.com') ||
    lower.includes('gsdp-inspections') ||
    (lower.includes('firebasestorage') && (lower.includes('.mp4') || lower.includes('video') || lower.includes('alt=media')))
  )
}

declare global {
  interface Window {
    YT?: any
    onYouTubeIframeAPIReady?: () => void
  }
}

export function AntiSkipVideoPlayer({
  videoUrl,
  title,
  durationMinutes,
  initialWatchedSeconds = 0,
  lessonId,
  isAlreadyComplete,
  isPreviewMode = false,
  onProgress,
  onComplete,
  onDurationDetected,
}: Props) {
  // Read local storage cache for resume position if available
  const getSavedResumeSeconds = useCallback(() => {
    let localSaved = 0
    if (lessonId && typeof window !== 'undefined') {
      try {
        const val = localStorage.getItem(`nafdac_qms_video_pos_${lessonId}`)
        if (val) localSaved = parseFloat(val) || 0
      } catch {}
    }
    return Math.max(initialWatchedSeconds ?? 0, localSaved)
  }, [lessonId, initialWatchedSeconds])

  const initialResume = getSavedResumeSeconds()
  const [maxWatchedTime, setMaxWatchedTime] = useState(initialResume)
  const [currentTime, setCurrentTime] = useState(initialResume)
  const [duration, setDuration] = useState((durationMinutes ?? 1) * 60)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [isCompletedState, setIsCompletedState] = useState(isAlreadyComplete)
  const [resumedBadge, setResumedBadge] = useState<number | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const maxWatchedRef = useRef(initialResume)
  const ytPlayerRef = useRef<any>(null)
  const ytIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const iframeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const elapsedRef = useRef(initialResume)
  const hasAppliedResumeRef = useRef(false)

  // Stable callback refs to prevent any timer resets on parent re-renders
  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete
  const onDurationDetectedRef = useRef(onDurationDetected)
  onDurationDetectedRef.current = onDurationDetected

  const ytId = getYouTubeId(videoUrl)
  const isDirect = isDirectVideo(videoUrl)
  const m365Info = formatM365Url(videoUrl, title)
  const isSharePoint = m365Info.isSharePointUrl || m365Info.isStreamVideoUrl
  const effectiveEmbedUrl = m365Info.embedUrl || videoUrl

  const markComplete = useCallback(() => {
    if (!isCompletedState) {
      setIsCompletedState(true)
      onCompleteRef.current()
    }
  }, [isCompletedState])

  // Reset or restore internal tracking when videoUrl, lessonId, or initialWatchedSeconds changes
  useEffect(() => {
    const resumeSecs = getSavedResumeSeconds()
    elapsedRef.current = resumeSecs
    maxWatchedRef.current = resumeSecs
    setMaxWatchedTime(resumeSecs)
    setCurrentTime(resumeSecs)
    setIsCompletedState(isAlreadyComplete)
    hasAppliedResumeRef.current = false
  }, [videoUrl, lessonId, isAlreadyComplete, getSavedResumeSeconds])

  // ─────────────────────────────────────────────────────────────
  // 1. Direct HTML5 Video Player Logic (MP4/WebM/Local Uploads)
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isDirect) return

    const vid = videoRef.current
    if (!vid) return

    const applyResumePosition = (targetSecs: number, vidDuration: number) => {
      if (hasAppliedResumeRef.current || isAlreadyComplete || isCompletedState || targetSecs <= 0) return
      const safeTime = vidDuration > 0 ? Math.min(targetSecs, Math.max(0, vidDuration - 2)) : targetSecs
      if (safeTime > 0) {
        try {
          vid.currentTime = safeTime
          setCurrentTime(safeTime)
          if (safeTime > maxWatchedRef.current) {
            maxWatchedRef.current = safeTime
            setMaxWatchedTime(safeTime)
          }
          hasAppliedResumeRef.current = true
          setResumedBadge(safeTime)
          setTimeout(() => setResumedBadge(null), 4000)
        } catch (err) {
          console.warn('Could not seek HTML5 video to resume time:', err)
        }
      }
    }

    const handleLoadedMetadata = () => {
      if (vid.duration && !isNaN(vid.duration) && isFinite(vid.duration)) {
        setDuration(vid.duration)
        onDurationDetectedRef.current?.(vid.duration)
        const resumeSecs = getSavedResumeSeconds()
        applyResumePosition(resumeSecs, vid.duration)
      }
    }

    const handleCanPlay = () => {
      if (!hasAppliedResumeRef.current) {
        const resumeSecs = getSavedResumeSeconds()
        applyResumePosition(resumeSecs, vid.duration || duration)
      }
    }

    const handleTimeUpdate = () => {
      const cur = vid.currentTime
      setCurrentTime(cur)

      // Save position to localStorage on each progress tick so reload/exit never loses exact timestamp
      if (lessonId && cur > 1) {
        try {
          localStorage.setItem(`nafdac_qms_video_pos_${lessonId}`, String(Math.floor(cur)))
        } catch {}
      }

      if (cur > maxWatchedRef.current) {
        maxWatchedRef.current = cur
        setMaxWatchedTime(cur)
        onProgressRef.current?.(Math.floor(cur), vid.duration || duration)
      }

      // Unlock completion as the video finishes (at >= 98% of actual runtime or on ended)
      const targetDuration = (vid.duration && !isNaN(vid.duration)) ? vid.duration : duration
      if (targetDuration > 0 && cur >= targetDuration * 0.98) {
        markComplete()
      }
    }

    const handleSeeking = () => {
      // In preview mode or once complete, allow seeking anywhere
      if (isPreviewMode || isAlreadyComplete || isCompletedState) return

      if (vid.currentTime > maxWatchedRef.current + 1.5) {
        vid.currentTime = maxWatchedRef.current
      }
    }

    const handlePlay = () => setIsPlaying(true)
    const handlePause = () => {
      setIsPlaying(false)
      if (vid.currentTime > 0) {
        onProgressRef.current?.(Math.floor(vid.currentTime), vid.duration || duration)
      }
    }
    const handleEnded = () => {
      setIsPlaying(false)
      if (vid.currentTime > 0) {
        onProgressRef.current?.(Math.floor(vid.currentTime), vid.duration || duration)
      }
      markComplete()
    }

    vid.addEventListener('loadedmetadata', handleLoadedMetadata)
    vid.addEventListener('canplay', handleCanPlay)
    vid.addEventListener('timeupdate', handleTimeUpdate)
    vid.addEventListener('seeking', handleSeeking)
    vid.addEventListener('play', handlePlay)
    vid.addEventListener('pause', handlePause)
    vid.addEventListener('ended', handleEnded)

    // In case metadata loaded before effect ran
    if (vid.readyState >= 1 && vid.duration) {
      handleLoadedMetadata()
    }

    return () => {
      vid.removeEventListener('loadedmetadata', handleLoadedMetadata)
      vid.removeEventListener('canplay', handleCanPlay)
      vid.removeEventListener('timeupdate', handleTimeUpdate)
      vid.removeEventListener('seeking', handleSeeking)
      vid.removeEventListener('play', handlePlay)
      vid.removeEventListener('pause', handlePause)
      vid.removeEventListener('ended', handleEnded)
    }
  }, [isDirect, duration, lessonId, isAlreadyComplete, isCompletedState, isPreviewMode, getSavedResumeSeconds, markComplete])

  // ─────────────────────────────────────────────────────────────
  // 2. YouTube Player Logic with Anti-Skip
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!ytId) return

    let isMounted = true

    const initYT = () => {
      if (!window.YT || !window.YT.Player) return

      const ytContainer = document.getElementById(`yt-player-${ytId}`)
      if (!ytContainer) return

      try {
        ytPlayerRef.current = new window.YT.Player(`yt-player-${ytId}`, {
          videoId: ytId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            enablejsapi: 1,
            origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
          events: {
            onReady: (e: any) => {
              if (!isMounted) return
              const dur = e.target.getDuration()
              if (dur && dur > 0) {
                setDuration(dur)
                onDurationDetectedRef.current?.(dur)
              }
              const resumeSecs = getSavedResumeSeconds()
              if (resumeSecs > 0 && !isAlreadyComplete && !isCompletedState) {
                try {
                  e.target.seekTo(resumeSecs, true)
                  setCurrentTime(resumeSecs)
                  setResumedBadge(resumeSecs)
                  setTimeout(() => setResumedBadge(null), 4000)
                } catch {}
              }
            },
            onStateChange: (e: any) => {
              if (!isMounted) return
              if (e.data === 1) {
                setIsPlaying(true)
                if (!ytIntervalRef.current) {
                  ytIntervalRef.current = setInterval(() => {
                    if (!ytPlayerRef.current || typeof ytPlayerRef.current.getCurrentTime !== 'function') return
                    const cur = ytPlayerRef.current.getCurrentTime() || 0
                    setCurrentTime(cur)

                    if (lessonId && cur > 1) {
                      try {
                        localStorage.setItem(`nafdac_qms_video_pos_${lessonId}`, String(Math.floor(cur)))
                      } catch {}
                    }

                    if (!isPreviewMode && cur > maxWatchedRef.current + 2.5 && !isAlreadyComplete && !isCompletedState) {
                      ytPlayerRef.current.seekTo(maxWatchedRef.current, true)
                    } else if (cur > maxWatchedRef.current) {
                      maxWatchedRef.current = cur
                      setMaxWatchedTime(cur)
                      const dur = ytPlayerRef.current.getDuration() || duration
                      onProgressRef.current?.(Math.floor(cur), dur)
                    }

                    const dur = ytPlayerRef.current.getDuration() || duration
                    if (dur > 0 && cur >= dur * 0.98) {
                      markComplete()
                    }
                  }, 500)
                }
              } else {
                setIsPlaying(false)
                if (ytIntervalRef.current) {
                  clearInterval(ytIntervalRef.current)
                  ytIntervalRef.current = null
                }
                if (e.data === 0) {
                  markComplete()
                }
              }
            },
          },
        })
      } catch (err) {
        console.warn('YouTube Player initialization fallback:', err)
      }
    }

    if (!window.YT) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      const firstScriptTag = document.getElementsByTagName('script')[0]
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag)
      window.onYouTubeIframeAPIReady = initYT
    } else {
      initYT()
    }

    return () => {
      isMounted = false
      if (ytIntervalRef.current) clearInterval(ytIntervalRef.current)
      if (ytPlayerRef.current && typeof ytPlayerRef.current.destroy === 'function') {
        try {
          ytPlayerRef.current.destroy()
        } catch { /* ignore */ }
      }
    }
  }, [ytId, duration, isAlreadyComplete, isCompletedState, isPreviewMode, markComplete])

  // ─────────────────────────────────────────────────────────────
  // 3. Generic iFrame Embeds (Loom / Stream / Vimeo / Drive)
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isDirect || ytId) return

    const requiredSecs = Math.max(10, (durationMinutes ?? 1) * 60 * 0.95)

    if (isAlreadyComplete) {
      setCurrentTime((durationMinutes ?? 1) * 60)
      setMaxWatchedTime((durationMinutes ?? 1) * 60)
      return
    }

    const initSecs = initialWatchedSeconds ?? 0
    if (elapsedRef.current < initSecs) {
      elapsedRef.current = initSecs
      setCurrentTime(initSecs)
      setMaxWatchedTime(initSecs)
    }

    if (iframeTimerRef.current) {
      clearInterval(iframeTimerRef.current)
    }

    iframeTimerRef.current = setInterval(() => {
      // Pause progress if user switches away from the browser tab (unless in preview mode)
      if (!isPreviewMode && typeof document !== 'undefined' && document.hidden) {
        return
      }

      elapsedRef.current += 1
      const elapsed = elapsedRef.current
      setCurrentTime(elapsed)
      setMaxWatchedTime(elapsed)
      onProgressRef.current?.(elapsed)

      if (elapsed >= requiredSecs) {
        if (iframeTimerRef.current) {
          clearInterval(iframeTimerRef.current)
          iframeTimerRef.current = null
        }
        markComplete()
      }
    }, 1000)

    return () => {
      if (iframeTimerRef.current) {
        clearInterval(iframeTimerRef.current)
        iframeTimerRef.current = null
      }
    }
  }, [videoUrl, isDirect, ytId, durationMinutes, isAlreadyComplete, initialWatchedSeconds, isPreviewMode, markComplete])

  // Helpers for custom controls
  const togglePlay = () => {
    if (!videoRef.current) return
    if (videoRef.current.paused) {
      videoRef.current.play()
    } else {
      videoRef.current.pause()
    }
  }

  const toggleMute = () => {
    if (!videoRef.current) return
    videoRef.current.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value)
    setVolume(val)
    if (videoRef.current) {
      videoRef.current.volume = val
      videoRef.current.muted = val === 0
      setIsMuted(val === 0)
    }
  }

  const handleCustomScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = (e.clientX - rect.left) / rect.width
    const targetTime = pos * duration

    // In normal mode, prevent scrubbing past max watched time
    if (!isPreviewMode && !isAlreadyComplete && !isCompletedState && targetTime > maxWatchedRef.current + 1) {
      return
    }

    videoRef.current.currentTime = targetTime
    setCurrentTime(targetTime)
  }

  const toggleFullscreen = () => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const maxWatchedPercent = duration > 0 ? Math.min(100, (maxWatchedTime / duration) * 100) : 0

  const handleGuardBlock = (e: React.MouseEvent | React.TouchEvent | React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div className="anti-skip-player-wrapper" ref={containerRef} style={{ position: 'relative' }}>
      {resumedBadge !== null && resumedBadge > 3 && (
        <div style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          color: '#ffffff',
          padding: '6px 14px',
          borderRadius: '20px',
          fontSize: '0.8rem',
          fontWeight: 600,
          zIndex: 40,
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          border: '1px solid rgba(255,255,255,0.2)',
          pointerEvents: 'none',
        }}>
          <span style={{ color: '#22c55e', fontSize: '0.9rem' }}>▶</span>
          <span>Resumed playback from {Math.floor(resumedBadge / 60)}:{String(Math.floor(resumedBadge % 60)).padStart(2, '0')}</span>
        </div>
      )}
      {/* ── CASE A: Direct Video (MP4 / WebM / Local Upload) ── */}
      {isDirect && (
        <div className="custom-video-container">
          <video
            ref={videoRef}
            src={videoUrl}
            className="modern-media-frame"
            playsInline
            controlsList="nodownload noplaybackrate"
            onClick={togglePlay}
          />

          {/* Custom Overlay Controls */}
          <div className="custom-video-controls">
            {/* Timeline Progress Bar */}
            <div className="timeline-track" onClick={handleCustomScrub} title="Seek within video">
              <div className="timeline-max-watched" style={{ width: `${maxWatchedPercent}%` }} />
              <div className="timeline-current" style={{ width: `${progressPercent}%` }} />
              {!isPreviewMode && !isAlreadyComplete && !isCompletedState && maxWatchedPercent < 100 && (
                <div
                  className="timeline-locked-region"
                  style={{ left: `${maxWatchedPercent}%`, width: `${100 - maxWatchedPercent}%` }}
                />
              )}
            </div>

            <div className="controls-row">
              <div className="controls-left">
                <button type="button" className="ctrl-btn" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>
                  {isPlaying ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  )}
                </button>

                <button type="button" className="ctrl-btn" onClick={toggleMute} aria-label={isMuted ? 'Unmute' : 'Mute'}>
                  {isMuted ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                  )}
                </button>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="volume-slider"
                  aria-label="Volume"
                />

                <span className="time-display">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="controls-right">
                <button type="button" className="ctrl-btn" onClick={toggleFullscreen} aria-label="Fullscreen">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CASE B: YouTube Embed ── */}
      {ytId && !isDirect && (
        <div className="youtube-video-container">
          <div id={`yt-player-${ytId}`} className="modern-media-frame" />
          
          {!isPreviewMode && !isAlreadyComplete && !isCompletedState && (
            <div
              className="iframe-timeline-guard"
              onClick={handleGuardBlock}
              onMouseDown={handleGuardBlock}
              onPointerDown={handleGuardBlock}
              onTouchStart={handleGuardBlock}
            />
          )}
        </div>
      )}

      {/* ── CASE C: Generic iFrame (Loom / Stream / Vimeo / Drive) ── */}
      {!isDirect && !ytId && (
        <div className="generic-video-container">
          <iframe
            src={effectiveEmbedUrl}
            className="modern-media-frame"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
          />

          {!isPreviewMode && !isAlreadyComplete && !isCompletedState && (
            <div
              className="iframe-timeline-guard"
              onClick={handleGuardBlock}
              onMouseDown={handleGuardBlock}
              onPointerDown={handleGuardBlock}
              onTouchStart={handleGuardBlock}
            />
          )}
        </div>
      )}

      {/* ── Helper Bar for SharePoint/Stream URLs (Fallback if browser blocks frame) ── */}
      {isSharePoint && (
        <div style={{
          marginTop: '0.75rem',
          padding: '0.85rem 1.15rem',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '8px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          fontSize: '0.85rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#334155' }}>
            <span style={{ fontSize: '1.2rem' }}>ℹ️</span>
            <span>
              <strong>NAFDAC Microsoft Stream Notice:</strong> If your browser blocks in-page playback due to enterprise security headers, click the button to open it in Microsoft Stream.
            </span>
          </div>
          <a
            href={m365Info.directLink}
            target="_blank"
            rel="noreferrer"
            className="button-secondary"
            style={{
              padding: '0.4rem 0.9rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#ffffff',
              textDecoration: 'none'
            }}
          >
            <span>Open in Microsoft Stream ↗</span>
          </a>
        </div>
      )}

      {/* ── Preview Mode QA Testing Bar ── */}
      {isPreviewMode && (
        <div style={{
          marginTop: '0.75rem',
          padding: '0.65rem 1rem',
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          fontSize: '0.82rem',
          color: '#1e40af'
        }}>
          <span>
            👁️ <strong>Admin Preview Mode:</strong> Timeline and playback restrictions are unlocked for testing.
          </span>
          <button
            type="button"
            onClick={markComplete}
            disabled={isCompletedState}
            style={{
              padding: '0.35rem 0.75rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              background: isCompletedState ? '#10b981' : '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: isCompletedState ? 'default' : 'pointer'
            }}
          >
            {isCompletedState ? '✓ Completed' : 'Fast-Forward / Test Complete'}
          </button>
        </div>
      )}
    </div>
  )
}
