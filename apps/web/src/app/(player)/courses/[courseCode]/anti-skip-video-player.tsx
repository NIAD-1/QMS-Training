'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

type Props = {
  videoUrl: string
  title: string
  durationMinutes: number | null
  isAlreadyComplete: boolean
  onProgress?: (secondsWatched: number) => void
  onComplete: () => void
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
    (lower.includes('firebasestorage') && (lower.includes('.mp4') || lower.includes('video')))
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
  isAlreadyComplete,
  onProgress,
  onComplete,
}: Props) {
  const [maxWatchedTime, setMaxWatchedTime] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState((durationMinutes ?? 1) * 60)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [showWarning, setShowWarning] = useState(false)
  const [warningMsg, setWarningMsg] = useState('')
  const [isCompletedState, setIsCompletedState] = useState(isAlreadyComplete)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const maxWatchedRef = useRef(0)
  const ytPlayerRef = useRef<any>(null)
  const ytIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const iframeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const elapsedRef = useRef(0)

  // Stable callback refs to prevent any timer resets on parent re-renders
  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const ytId = getYouTubeId(videoUrl)
  const isDirect = isDirectVideo(videoUrl)

  const triggerWarning = useCallback((msg: string) => {
    setWarningMsg(msg)
    setShowWarning(true)
    setTimeout(() => setShowWarning(false), 3500)
  }, [])

  const markComplete = useCallback(() => {
    if (!isCompletedState) {
      setIsCompletedState(true)
      onCompleteRef.current()
    }
  }, [isCompletedState])

  // Reset internal tracking when videoUrl changes
  useEffect(() => {
    elapsedRef.current = 0
    maxWatchedRef.current = 0
    setMaxWatchedTime(0)
    setCurrentTime(0)
    setIsCompletedState(isAlreadyComplete)
  }, [videoUrl, isAlreadyComplete])

  // ─────────────────────────────────────────────────────────────
  // 1. Direct HTML5 Video Player Logic (MP4/WebM)
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isDirect) return

    const vid = videoRef.current
    if (!vid) return

    const handleLoadedMetadata = () => {
      if (vid.duration && !isNaN(vid.duration) && isFinite(vid.duration)) {
        setDuration(vid.duration)
      }
    }

    const handleTimeUpdate = () => {
      const cur = vid.currentTime
      setCurrentTime(cur)

      if (cur > maxWatchedRef.current) {
        maxWatchedRef.current = cur
        setMaxWatchedTime(cur)
        onProgressRef.current?.(Math.floor(cur))
      }

      const targetDuration = (vid.duration && !isNaN(vid.duration)) ? vid.duration : duration
      if (targetDuration > 0 && cur >= targetDuration * 0.95) {
        markComplete()
      }
    }

    const handleSeeking = () => {
      if (isAlreadyComplete || isCompletedState) return

      if (vid.currentTime > maxWatchedRef.current + 1.5) {
        vid.currentTime = maxWatchedRef.current
        triggerWarning('🔒 Fast-forwarding is restricted during training. You can only seek backward to previously watched sections.')
      }
    }

    const handlePlay = () => setIsPlaying(true)
    const handlePause = () => setIsPlaying(false)
    const handleEnded = () => {
      setIsPlaying(false)
      markComplete()
    }

    vid.addEventListener('loadedmetadata', handleLoadedMetadata)
    vid.addEventListener('timeupdate', handleTimeUpdate)
    vid.addEventListener('seeking', handleSeeking)
    vid.addEventListener('play', handlePlay)
    vid.addEventListener('pause', handlePause)
    vid.addEventListener('ended', handleEnded)

    return () => {
      vid.removeEventListener('loadedmetadata', handleLoadedMetadata)
      vid.removeEventListener('timeupdate', handleTimeUpdate)
      vid.removeEventListener('seeking', handleSeeking)
      vid.removeEventListener('play', handlePlay)
      vid.removeEventListener('pause', handlePause)
      vid.removeEventListener('ended', handleEnded)
    }
  }, [isDirect, duration, isAlreadyComplete, isCompletedState, markComplete, triggerWarning])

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
              if (dur && dur > 0) setDuration(dur)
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

                    if (cur > maxWatchedRef.current + 2.5 && !isAlreadyComplete && !isCompletedState) {
                      ytPlayerRef.current.seekTo(maxWatchedRef.current, true)
                      triggerWarning('🔒 Fast-forwarding is restricted. Please watch the complete training video.')
                    } else if (cur > maxWatchedRef.current) {
                      maxWatchedRef.current = cur
                      setMaxWatchedTime(cur)
                      onProgressRef.current?.(Math.floor(cur))
                    }

                    const dur = ytPlayerRef.current.getDuration() || duration
                    if (dur > 0 && cur >= dur * 0.95) {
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
  }, [ytId, duration, isAlreadyComplete, isCompletedState, markComplete, triggerWarning])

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

    if (iframeTimerRef.current) {
      clearInterval(iframeTimerRef.current)
    }

    iframeTimerRef.current = setInterval(() => {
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
  }, [videoUrl, isDirect, ytId, durationMinutes, isAlreadyComplete, markComplete])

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

    if (!isAlreadyComplete && !isCompletedState && targetTime > maxWatchedRef.current + 1) {
      triggerWarning('🔒 Fast-forwarding is restricted. You can only scrub back to reviewed content.')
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
    triggerWarning('🔒 Fast-forwarding is restricted during training. Please watch the complete training video.')
  }

  return (
    <div className="anti-skip-player-wrapper" ref={containerRef}>
      {/* Toast Warning */}
      {showWarning && (
        <div className="anti-skip-warning-banner">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
          <span>{warningMsg}</span>
        </div>
      )}

      {/* ── CASE A: Direct Video (MP4 / WebM) with Strict Seek Guard ── */}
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

          {/* Custom Anti-Skip Overlay Controls */}
          <div className="custom-video-controls">
            {/* Timeline Progress Bar */}
            <div className="timeline-track" onClick={handleCustomScrub} title="Click to seek within watched area">
              <div className="timeline-max-watched" style={{ width: `${maxWatchedPercent}%` }} />
              <div className="timeline-current" style={{ width: `${progressPercent}%` }} />
              {!isAlreadyComplete && !isCompletedState && maxWatchedPercent < 100 && (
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
                {!isAlreadyComplete && !isCompletedState && (
                  <span className="anti-skip-badge">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    Anti-Skip Active
                  </span>
                )}
                {(isAlreadyComplete || isCompletedState) && (
                  <span className="anti-skip-badge completed">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                    Completed
                  </span>
                )}

                <button type="button" className="ctrl-btn" onClick={toggleFullscreen} aria-label="Fullscreen">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CASE B: YouTube Embed with API Seek Protection ── */}
      {ytId && !isDirect && (
        <div className="youtube-video-container">
          <div id={`yt-player-${ytId}`} className="modern-media-frame" />
          
          {!isAlreadyComplete && !isCompletedState && (
            <div
              className="iframe-timeline-guard"
              onClick={handleGuardBlock}
              onMouseDown={handleGuardBlock}
              onPointerDown={handleGuardBlock}
              onTouchStart={handleGuardBlock}
              title="Fast-forwarding disabled during training"
            >
              <div className="guard-label">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span>Anti-Skip Guard Enabled ({formatTime(maxWatchedTime)} / {formatTime(duration)})</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CASE C: Generic iFrame (Loom / Stream / Vimeo / Drive) ── */}
      {!isDirect && !ytId && (
        <div className="generic-video-container">
          <iframe
            src={videoUrl}
            className="modern-media-frame"
            allow="autoplay; fullscreen"
            allowFullScreen
          />

          {/* Timeline Guard for Generic IFrames — covers entire scrubber bar area */}
          {!isAlreadyComplete && !isCompletedState && (
            <div
              className="iframe-timeline-guard"
              onClick={handleGuardBlock}
              onMouseDown={handleGuardBlock}
              onPointerDown={handleGuardBlock}
              onTouchStart={handleGuardBlock}
              title="Fast-forwarding disabled during training"
            >
              <div className="guard-label">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span>Anti-Skip Active — {formatTime(maxWatchedTime)} / {formatTime((durationMinutes ?? 1) * 60)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
