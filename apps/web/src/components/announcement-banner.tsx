'use client'

import { useState, useEffect } from 'react'

const BANNER_DISMISS_KEY = 'qms_migration_banner_dismissed'

export function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState(true) // Start hidden to avoid flash

  useEffect(() => {
    const wasDismissed = localStorage.getItem(BANNER_DISMISS_KEY)
    if (!wasDismissed) {
      setDismissed(false)
    }
  }, [])

  if (dismissed) return null

  return (
    <div
      role="alert"
      aria-live="polite"
      style={{
        background: 'linear-gradient(135deg, #0f2d59 0%, #1a4b8c 100%)',
        color: '#ffffff',
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        borderBottom: '3px solid #d4af37',
        fontSize: '0.9rem',
        lineHeight: '1.5',
        position: 'relative',
      }}
    >
      <span style={{ fontSize: '1.4rem', flexShrink: 0, marginTop: '1px' }} aria-hidden="true">
        📢
      </span>
      <div style={{ flex: 1 }}>
        <strong style={{ display: 'block', marginBottom: '4px', fontSize: '0.95rem', color: '#d4af37' }}>
          Platform Migration Notice
        </strong>
        <span>
          The NAFDAC QMS Academy has been migrated to a new, faster hosting platform.{' '}
          <strong>All your training records, certificates, assessment scores, and course progress are fully intact.</strong>{' '}
          No action is required on your part — simply continue your learning as usual. If you experience any issues, please contact{' '}
          <a href="mailto:qms.office@nafdac.gov.ng" style={{ color: '#93c5fd', textDecoration: 'underline' }}>
            qms.office@nafdac.gov.ng
          </a>.
        </span>
      </div>
      <button
        onClick={() => {
          localStorage.setItem(BANNER_DISMISS_KEY, 'true')
          setDismissed(true)
        }}
        aria-label="Dismiss announcement"
        style={{
          background: 'rgba(255,255,255,0.15)',
          border: '1px solid rgba(255,255,255,0.3)',
          color: '#ffffff',
          borderRadius: '6px',
          padding: '4px 10px',
          cursor: 'pointer',
          fontSize: '0.8rem',
          fontWeight: 600,
          flexShrink: 0,
          marginTop: '1px',
        }}
      >
        ✕
      </button>
    </div>
  )
}
