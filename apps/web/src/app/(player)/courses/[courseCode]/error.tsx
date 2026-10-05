'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'

export default function CoursePlayerError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Course player caught exception:', error)
  }, [error])

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      backgroundColor: '#f4f6f8',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        maxWidth: '540px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        padding: '2.5rem',
        textAlign: 'center',
        boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        border: '1px solid #e2e8f0'
      }}>
        <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={68} height={68} style={{ margin: '0 auto 1.25rem' }} priority />
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          background: '#fee2e2',
          color: '#991b1b',
          fontSize: '0.78rem',
          fontWeight: 700,
          padding: '0.25rem 0.75rem',
          borderRadius: '999px',
          marginBottom: '0.85rem'
        }}>
          System Notice: Temporary Player Interruption
        </div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.6rem' }}>
          Player State Recovered
        </h2>
        <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
          Your completed training progress has been preserved. An unexpected transition occurred while navigating the assessment or player. You can resume playback or return safely to your dashboard.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: '0.85rem 1.5rem',
              backgroundColor: '#0f5132',
              color: '#ffffff',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.95rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(15,81,50,0.2)'
            }}
          >
            Resume Learning Session ↻
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '0.85rem 1.5rem',
              backgroundColor: '#f1f5f9',
              color: '#334155',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.95rem',
              border: '1px solid #cbd5e1',
              cursor: 'pointer'
            }}
          >
            Reload Course Reader
          </button>
          <Link
            href="/dashboard"
            style={{
              display: 'inline-block',
              padding: '0.75rem 1.5rem',
              color: '#0369a1',
              fontWeight: 600,
              fontSize: '0.9rem',
              textDecoration: 'none'
            }}
          >
            ← Return to Academy Dashboard
          </Link>
        </div>
      </div>
    </main>
  )
}
