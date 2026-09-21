'use client'

import { useState, useRef, useEffect } from 'react'

interface FloatingAudioPlayerProps {
  src: string
  title?: string
  isBackgroundMusic?: boolean
}

export function FloatingAudioPlayer({ src, title = 'Audio Narration', isBackgroundMusic = false }: FloatingAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [isLooping, setIsLooping] = useState(isBackgroundMusic)
  const [isMinimized, setIsMinimized] = useState(false)

  useEffect(() => {
    setIsPlaying(false)
    setCurrentTime(0)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }, [src])

  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true)
      }).catch(err => {
        console.warn('Audio play prevented by browser policy:', err)
      })
    }
  }

  const toggleMute = () => {
    if (!audioRef.current) return
    audioRef.current.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const toggleLoop = () => {
    if (!audioRef.current) return
    audioRef.current.loop = !isLooping
    setIsLooping(!isLooping)
  }

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs === 0) return '0:00'
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        background: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '30px',
        boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
        padding: isMinimized ? '6px 12px' : '8px 16px',
        gap: '10px',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        backdropFilter: 'blur(10px)',
        maxWidth: '90vw',
      }}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        loop={isLooping}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime)
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration)
        }}
        onEnded={() => {
          if (!isLooping) setIsPlaying(false)
        }}
      />

      {/* Play/Pause Button */}
      <button
        type="button"
        onClick={togglePlay}
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          border: 'none',
          background: isPlaying ? '#0f5132' : '#0d83c2',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          flexShrink: 0,
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          transition: 'transform 0.15s, background 0.2s',
        }}
        title={isPlaying ? 'Pause Audio' : 'Play Audio Guide / Voiceover'}
      >
        {isPlaying ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: '2px' }}>
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
        )}
      </button>

      {!isMinimized && (
        <>
          {/* Track Info */}
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: '110px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>
              {isLooping ? '🎵 Background Music' : '🎙️ Voiceover Audio'}
            </span>
            <span style={{ fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace' }}>
              {formatTime(currentTime)} {duration > 0 ? `/ ${formatTime(duration)}` : ''}
            </span>
          </div>

          {/* Loop / Repeat Button */}
          <button
            type="button"
            onClick={toggleLoop}
            style={{
              background: isLooping ? '#eaf5ee' : 'transparent',
              border: isLooping ? '1px solid #a7f3d0' : 'none',
              borderRadius: '6px',
              padding: '4px',
              cursor: 'pointer',
              color: isLooping ? '#0f5132' : '#94a3b8',
              fontSize: '0.75rem',
              fontWeight: 600,
            }}
            title={isLooping ? 'Loop is ON' : 'Loop is OFF'}
          >
            🔁
          </button>

          {/* Mute Button */}
          <button
            type="button"
            onClick={toggleMute}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.9rem',
              padding: '2px',
            }}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </>
      )}

      {/* Minimize / Expand Toggle */}
      <button
        type="button"
        onClick={() => setIsMinimized(!isMinimized)}
        style={{
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: '#94a3b8',
          fontSize: '0.7rem',
          padding: '2px',
        }}
        title={isMinimized ? 'Expand Audio Player' : 'Minimize Player'}
      >
        {isMinimized ? '◀' : '✕'}
      </button>
    </div>
  )
}
