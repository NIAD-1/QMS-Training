'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export type SmartSlide = {
  id: string
  type: 'content' | 'question'
  title?: string
  text?: string
  bgImage?: string
  // For questions:
  question?: string
  options?: string[]
  correctAnswer?: number
}

type SmartDeckPlayerProps = {
  slidesRawJson: string
  onComplete: () => void
}

export function SmartDeckPlayer({ slidesRawJson, onComplete }: SmartDeckPlayerProps) {
  const [slides, setSlides] = useState<SmartSlide[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isAudioPlaying, setIsAudioPlaying] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [answerState, setAnswerState] = useState<'idle' | 'correct' | 'incorrect'>('idle')
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    try {
      const parsed = JSON.parse(slidesRawJson)
      setSlides(Array.isArray(parsed) ? parsed : [])
    } catch {
      setSlides([{ id: 'error', type: 'content', title: 'Error', text: 'Failed to load deck data.' }])
    }
  }, [slidesRawJson])

  // Initialize dummy audio element
  useEffect(() => {
    // using a silent dummy track if we don't have real audio
    const audio = new Audio('https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3')
    audio.loop = true
    audio.volume = 0.2
    audioRef.current = audio

    return () => {
      audio.pause()
      audio.src = ''
    }
  }, [])

  const toggleAudio = () => {
    if (!audioRef.current) return
    if (isAudioPlaying) {
      audioRef.current.pause()
      setIsAudioPlaying(false)
    } else {
      audioRef.current.play().catch(() => {})
      setIsAudioPlaying(true)
    }
  }

  if (slides.length === 0) return <div style={{ padding: '2rem' }}>Loading smart deck...</div>

  const currentSlide = slides[currentIndex]
  const isLastSlide = currentIndex === slides.length - 1

  const handleNext = () => {
    if (currentSlide.type === 'question' && answerState !== 'correct') {
      return // Must answer correctly
    }
    
    if (isLastSlide) {
      onComplete()
    } else {
      setCurrentIndex(c => c + 1)
      setSelectedAnswer(null)
      setAnswerState('idle')
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(c => c - 1)
      setSelectedAnswer(null)
      setAnswerState('idle')
    }
  }

  const handleSelectAnswer = (idx: number) => {
    if (answerState === 'correct') return // lock if already got it right
    setSelectedAnswer(idx)
    if (idx === currentSlide.correctAnswer) {
      setAnswerState('correct')
    } else {
      setAnswerState('incorrect')
    }
  }

  return (
    <div className="smart-deck-container" style={{
      position: 'relative', width: '100%', height: 'calc(100vh - 120px)', minHeight: '600px',
      backgroundColor: '#0f172a', borderRadius: '16px', overflow: 'hidden',
      display: 'flex', flexDirection: 'column', color: 'white',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      
      {/* Background with subtle animation */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: currentSlide.bgImage ? `url(${currentSlide.bgImage})` : 'linear-gradient(to bottom right, #0f172a, #1e293b, #064e3b)',
        backgroundSize: 'cover', backgroundPosition: 'center',
        opacity: 0.6, zIndex: 0, transition: 'all 1s ease'
      }} />

      {/* Top Header */}
      <div style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', padding: '1.5rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {slides.map((_, i) => (
            <div key={i} style={{
              height: '4px', width: '32px', borderRadius: '2px',
              backgroundColor: i <= currentIndex ? '#10b981' : 'rgba(255,255,255,0.2)',
              transition: 'all 0.3s'
            }} />
          ))}
        </div>
        <button onClick={toggleAudio} style={{
          background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', padding: '0.5rem 1rem',
          borderRadius: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
          backdropFilter: 'blur(10px)'
        }}>
          {isAudioPlaying ? (
            <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg> Focus Audio On</>
          ) : (
            <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg> Focus Audio Off</>
          )}
        </button>
      </div>

      {/* Slide Content Area */}
      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            style={{ maxWidth: '800px', width: '100%' }}
          >
            {currentSlide.type === 'content' ? (
              <div style={{ textAlign: 'center' }}>
                <h1 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1.5rem', letterSpacing: '-0.02em', background: 'linear-gradient(to right, #fff, #a7f3d0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  {currentSlide.title}
                </h1>
                <p style={{ fontSize: '1.25rem', lineHeight: 1.8, color: '#e2e8f0' }}>
                  {currentSlide.text}
                </p>
              </div>
            ) : (
              <div style={{ background: 'rgba(255,255,255,0.05)', padding: '3rem', borderRadius: '24px', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: '#10b981' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                  <span style={{ fontWeight: 600, letterSpacing: '0.05em' }}>KNOWLEDGE CHECK</span>
                </div>
                <h2 style={{ fontSize: '2rem', marginBottom: '2rem', lineHeight: 1.4 }}>{currentSlide.question}</h2>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {currentSlide.options?.map((opt, idx) => {
                    const isSelected = selectedAnswer === idx
                    const isCorrect = idx === currentSlide.correctAnswer
                    let bg = 'rgba(255,255,255,0.1)'
                    let border = '1px solid transparent'
                    if (isSelected) {
                      if (answerState === 'correct') { bg = 'rgba(16, 185, 129, 0.2)'; border = '1px solid #10b981' }
                      else if (answerState === 'incorrect') { bg = 'rgba(239, 68, 68, 0.2)'; border = '1px solid #ef4444' }
                      else { border = '1px solid #fff' }
                    } else if (answerState === 'correct' && isCorrect) {
                       bg = 'rgba(16, 185, 129, 0.2)'; border = '1px solid #10b981'
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectAnswer(idx)}
                        disabled={answerState === 'correct'}
                        style={{
                          background: bg, border, padding: '1.25rem', borderRadius: '12px',
                          color: 'white', fontSize: '1.1rem', textAlign: 'left', cursor: answerState === 'correct' ? 'default' : 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
                {answerState === 'incorrect' && (
                  <p style={{ color: '#fca5a5', marginTop: '1rem', textAlign: 'center' }}>Not quite right. Try again!</p>
                )}
                {answerState === 'correct' && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ color: '#6ee7b7', marginTop: '1rem', textAlign: 'center', fontWeight: 600 }}>
                    Correct! You may proceed to the next slide.
                  </motion.p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', padding: '1.5rem 2rem', background: 'linear-gradient(to top, rgba(0,0,0,0.5), transparent)' }}>
        <button onClick={handlePrev} disabled={currentIndex === 0} style={{
          background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: 'white',
          padding: '0.75rem 1.5rem', borderRadius: '8px', cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
          opacity: currentIndex === 0 ? 0.5 : 1
        }}>
          Previous
        </button>
        
        <button onClick={handleNext} disabled={currentSlide.type === 'question' && answerState !== 'correct'} style={{
          background: (currentSlide.type === 'question' && answerState !== 'correct') ? 'rgba(255,255,255,0.1)' : '#10b981',
          border: 'none', color: 'white', fontWeight: 600,
          padding: '0.75rem 2rem', borderRadius: '8px', cursor: (currentSlide.type === 'question' && answerState !== 'correct') ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '0.5rem'
        }}>
          {isLastSlide ? 'Complete Lesson' : 'Next'}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  )
}
