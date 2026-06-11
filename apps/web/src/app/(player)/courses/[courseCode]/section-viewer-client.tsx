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
}

export function SectionViewerClient({ sections, courseTitle }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeSection, setActiveSection] = useState(0)
  const [visibleSections, setVisibleSections] = useState<Set<number>>(new Set([0]))

  // Intersection Observer for entrance animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = parseInt(entry.target.getAttribute('data-section-idx') || '0')
          if (entry.isIntersecting) {
            setVisibleSections(prev => new Set(prev).add(idx))
            if (entry.intersectionRatio > 0.5) {
              setActiveSection(idx)
            }
          }
        })
      },
      {
        root: containerRef.current,
        threshold: [0.1, 0.5],
      }
    )

    const sectionEls = containerRef.current?.querySelectorAll('.section-page')
    sectionEls?.forEach(el => observer.observe(el))

    return () => observer.disconnect()
  }, [sections.length])

  const scrollToSection = useCallback((idx: number) => {
    const el = containerRef.current?.querySelector(`[data-section-idx="${idx}"]`)
    el?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  return (
    <div className="section-viewer-root">
      {/* Progress dots */}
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

      {/* Page counter */}
      <div className="section-counter">
        {activeSection + 1} / {sections.length}
      </div>

      {/* Scroll-snap container */}
      <div ref={containerRef} className="section-scroll-container">
        {sections.map((section, i) => (
          <div
            key={i}
            data-section-idx={i}
            className={`section-page ${visibleSections.has(i) ? 'visible' : ''} layout-${section.layout} anim-${section.animation || 'fade-up'}`}
            style={{ backgroundColor: section.bgColor }}
          >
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
