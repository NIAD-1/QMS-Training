'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

export type ContentSection = {
  order: number
  title: string
  body: string
  bgColor: string
  layout: 'default' | 'centered' | 'title-only'
  animation?: 'fade-up' | 'fade-in' | 'slide-left' | 'slide-right' | 'scale-up' | 'zoom'
}

type Props = {
  sections: ContentSection[]
  courseTitle?: string
  onSectionChange?: (index: number) => void
}

export function SectionViewerClient({ sections, courseTitle, onSectionChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeSection, setActiveSection] = useState(0)

  // Real-time scrolling style applicator (for 60fps scroll-driven transitions)
  const updateSlideTransitions = useCallback(() => {
    if (!containerRef.current) return
    const container = containerRef.current
    const scrollY = container.scrollTop
    const height = container.clientHeight
    if (height <= 0) return

    // Update active section index
    const index = Math.round(scrollY / height)
    if (index >= 0 && index < sections.length) {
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
      
      // progress is:
      // -1 when slide has fully scrolled up/away
      // 0 when slide is perfectly active and centered
      // 1 when slide is fully down waiting to scroll up
      const progress = (scrollY - slideOffset) / height

      let opacity = 0
      let scale = 0.93
      let yOffset = 30

      if (progress >= -1 && progress <= 1) {
        // Active slide or adjacent transitioning slide
        const absProgress = Math.abs(progress)
        opacity = 1 - absProgress
        scale = 1 - (absProgress * 0.07)
        yOffset = progress * 40 // Parallax shift
      } else if (progress < -1) {
        // Past slides
        opacity = 0
        scale = 0.93
        yOffset = -40
      } else {
        // Future slides
        opacity = 0
        scale = 0.93
        yOffset = 40
      }

      // Apply the styling directly to the slide's inner glass container
      const innerEl = slideEl.querySelector('.section-inner') as HTMLDivElement
      if (innerEl) {
        innerEl.style.opacity = `${opacity}`
        innerEl.style.transform = `scale(${scale}) translateY(${yOffset}px)`
      }
    })
  }, [sections.length, activeSection, onSectionChange])

  // Attach scroll event
  const handleScroll = () => {
    updateSlideTransitions()
  }

  // Trigger initial alignment on mount and whenever height/layout recalculates
  useEffect(() => {
    // Wait a brief tick for DOM and layout sizes to settle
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

  // Calculate percentage of progress
  const progressPercent = sections.length > 0 
    ? ((activeSection + 1) / sections.length) * 100 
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
        {sections.map((_, i) => (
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
        {activeSection + 1} / {sections.length}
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
            className={`section-page layout-${section.layout}`}
            style={{ backgroundColor: section.bgColor }}
          >
            {/* Styled Content Container Card */}
            <div className="section-inner">
              {/* Section number badge */}
              <div className="section-badge">{String(i + 1).padStart(2, '0')}</div>

              {/* Title */}
              <h2 className="section-title">{section.title}</h2>

              {/* Body content */}
              {section.body && (
                <div
                  className="section-body"
                  dangerouslySetInnerHTML={{ __html: section.body }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
