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
  const [visibleSections, setVisibleSections] = useState<Set<number>>(new Set([0]))

  // Fallback observer just to trigger entrance animations of offscreen elements
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = parseInt(entry.target.getAttribute('data-section-idx') || '0')
          if (entry.isIntersecting) {
            setVisibleSections(prev => new Set(prev).add(idx))
          }
        })
      },
      {
        root: containerRef.current,
        threshold: 0.1,
      }
    )

    const sectionEls = containerRef.current?.querySelectorAll('.section-page')
    sectionEls?.forEach(el => observer.observe(el))

    return () => observer.disconnect()
  }, [sections.length])

  // Scroll handler to accurately determine active section index (for dots and progress bar)
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return
    const container = containerRef.current
    
    // We compute the active page index by dividing scrollTop by viewport height
    const scrollHeight = container.clientHeight
    if (scrollHeight <= 0) return
    
    const index = Math.round(container.scrollTop / scrollHeight)
    if (index >= 0 && index < sections.length) {
      setActiveSection(index)
      onSectionChange?.(index)
      // Also mark as visible in case observer missed it
      setVisibleSections(prev => {
        if (prev.has(index)) return prev
        const next = new Set(prev)
        next.add(index)
        return next
      })
    }
  }, [sections.length, onSectionChange])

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
            className={`section-page ${visibleSections.has(i) ? 'visible' : ''} layout-${section.layout} anim-${section.animation || 'fade-up'}`}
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
