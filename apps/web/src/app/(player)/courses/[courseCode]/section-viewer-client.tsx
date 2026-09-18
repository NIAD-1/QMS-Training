'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

export type ContentSection = {
  order: number
  title: string
  body: string
  badge?: string
  takeaway?: string
  bgColor?: string
  layout?: 'default' | 'centered' | 'title-only'
  animation?: 'fade-up' | 'fade-in' | 'slide-left' | 'slide-right' | 'scale-up' | 'zoom'
}

type Props = {
  sections: ContentSection[]
  courseTitle?: string
  onSectionChange?: (index: number) => void
  onStartQuiz?: () => void
  quizButtonLabel?: string
  isQuizPassed?: boolean
}

export function SectionViewerClient({
  sections,
  courseTitle,
  onSectionChange,
  onStartQuiz,
  quizButtonLabel,
  isQuizPassed,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeSection, setActiveSection] = useState(0)

  const totalPages = onStartQuiz ? sections.length + 1 : sections.length

  // Real-time scrolling style applicator (for 60fps scroll-driven transitions)
  const updateSlideTransitions = useCallback(() => {
    if (!containerRef.current) return
    const container = containerRef.current
    const scrollY = container.scrollTop
    const height = container.clientHeight
    if (height <= 0) return

    // Update active section index
    const index = Math.round(scrollY / height)
    if (index >= 0 && index < totalPages) {
      if (index !== activeSection) {
        setActiveSection(index)
        onSectionChange?.(index)
      }
    }

    // Apply real-time cross-fade and scale transitions to each slide
    const slideEls = container.querySelectorAll('.section-page')
    slideEls.forEach((el, idx) => {
      const slideEl = el as HTMLDivElement
      const slideOffset = idx * height
      
      const progress = (scrollY - slideOffset) / height

      let opacity = 0
      let scale = 0.93
      let yOffset = 30

      if (progress >= -1 && progress <= 1) {
        const absProgress = Math.abs(progress)
        opacity = 1 - absProgress
        scale = 1 - (absProgress * 0.07)
        yOffset = progress * 40
      } else if (progress < -1) {
        opacity = 0
        scale = 0.93
        yOffset = -40
      } else {
        opacity = 0
        scale = 0.93
        yOffset = 40
      }

      const innerEl = slideEl.querySelector('.section-inner') as HTMLDivElement
      if (innerEl) {
        innerEl.style.opacity = `${opacity}`
        innerEl.style.transform = `scale(${scale}) translateY(${yOffset}px)`
      }
    })
  }, [totalPages, activeSection, onSectionChange])

  // Attach scroll event
  const handleScroll = () => {
    updateSlideTransitions()
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      updateSlideTransitions()
    }, 100)

    window.addEventListener('resize', updateSlideTransitions)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', updateSlideTransitions)
    }
  }, [updateSlideTransitions])

  const scrollToSection = useCallback((idx: number) => {
    const el = containerRef.current?.querySelector(`[data-section-idx="${idx}"]`)
    el?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const progressPercent = totalPages > 0 
    ? ((activeSection + 1) / totalPages) * 100 
    : 0

  return (
    <div className="section-viewer-root">
      {/* Sleek Horizontal Progress Bar */}
      <div className="section-progress-track">
        <div 
          className="section-progress-bar" 
          style={{ width: `${progressPercent}%` }} 
        />
      </div>

      {/* Progress dots (floating right) */}
      <div className="section-dots">
        {Array.from({ length: totalPages }).map((_, i) => (
          <button
            key={i}
            className={`section-dot ${activeSection === i ? 'active' : ''}`}
            onClick={() => scrollToSection(i)}
            aria-label={`Go to section ${i + 1}`}
          />
        ))}
      </div>

      {/* Page counter (floating bottom right) */}
      <div className="section-counter">
        {activeSection + 1} / {totalPages}
      </div>

      {/* Scroll-snap container */}
      <div 
        ref={containerRef} 
        onScroll={handleScroll}
        className="section-scroll-container"
      >
        {sections.map((section, i) => (
          <div
            key={i}
            data-section-idx={i}
            className={`section-page layout-${section.layout || 'default'}`}
            style={{ backgroundColor: section.bgColor || '#ffffff' }}
          >
            {/* Styled Content Container Card */}
            <div className="section-inner">
              {/* Section number & badge */}
              <div className="section-badge">
                SECTION {String(i + 1).padStart(2, '0')} {section.badge ? `• ${section.badge}` : ''}
              </div>

              {/* Title */}
              <h2 className="section-title">{section.title}</h2>

              {/* Body content */}
              {section.body && (
                <div
                  className="section-body"
                  dangerouslySetInnerHTML={{ __html: section.body }}
                />
              )}

              {/* Highlighted Takeaway Callout */}
              {section.takeaway && (
                <div style={{
                  marginTop: '1.5rem',
                  backgroundColor: '#f0fdf4',
                  borderLeft: '4px solid #0f5132',
                  borderRadius: '6px',
                  padding: '0.85rem 1rem',
                  fontSize: '0.88rem',
                  color: '#166534',
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: '#0f5132' }}>Key Regulatory Rule:</strong> {section.takeaway}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Docked Assessment Phase-Gate Card (Unlocked upon completing sections) */}
        {onStartQuiz && (
          <div
            data-section-idx={sections.length}
            className="section-page layout-centered"
            style={{ backgroundColor: '#f8fafc' }}
          >
            <div className="section-inner" style={{ textAlign: 'center', maxWidth: '720px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', padding: '3rem 2.5rem' }}>
              <div className="section-badge" style={{ backgroundColor: isQuizPassed ? '#eaf5ee' : '#eff6ff', color: isQuizPassed ? '#0f5132' : '#2563eb' }}>
                {isQuizPassed ? '✓ ASSESSMENT COMPLETED' : '🔓 ASSESSMENT UNLOCKED'}
              </div>

              <h2 className="section-title" style={{ color: '#0f172a', marginBottom: '0.75rem', fontSize: '1.75rem' }}>
                {isQuizPassed ? 'Section Verified & Passed!' : 'Course Assessment Unlocked'}
              </h2>

              <p style={{ color: '#475569', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2rem' }}>
                {isQuizPassed
                  ? 'You have successfully passed the assessment for this section. Proceed to continue your training.'
                  : `You have completed all ${sections.length} presentation sections. Take the comprehension assessment below to test your mastery and advance.`}
              </p>

              <button
                type="button"
                onClick={onStartQuiz}
                style={{
                  padding: '1rem 2.25rem',
                  borderRadius: '8px',
                  backgroundColor: '#0f5132',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '1.02rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(15, 81, 50, 0.35)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  transition: 'transform 0.15s ease',
                }}
              >
                {quizButtonLabel || 'Take Assessment Now →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
