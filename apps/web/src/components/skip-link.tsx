'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

/**
 * Skip to Main Content Link
 * 
 * Accessibility feature that allows keyboard users to bypass
 * repetitive navigation and jump directly to main content.
 * Appears on first Tab key press, hidden otherwise.
 */
export function SkipLink() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Show skip link when Tab is pressed
      if (e.key === 'Tab') {
        setIsVisible(true)
      }
    }

    const handleMouseDown = () => {
      // Hide when mouse is used
      setIsVisible(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('mousedown', handleMouseDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('mousedown', handleMouseDown)
    }
  }, [])

  return (
    <a
      href="#main-content"
      className="skip-link"
      style={{
        position: 'absolute',
        top: isVisible ? '0' : '-40px',
        left: '0',
        background: '#2563eb',
        color: 'white',
        padding: '8px 16px',
        zIndex: 10000,
        textDecoration: 'none',
        fontWeight: 600,
        borderRadius: '0 0 4px 0',
        transition: 'top 0.2s ease'
      }}
      tabIndex={0}
    >
      Skip to main content
    </a>
  )
}
