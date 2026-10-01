'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'

export default function AdminCourseStudioError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[AdminCourseStudio] Runtime Error Caught:', error)
  }, [error])

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      backgroundColor: '#f8fafc',
      fontFamily: 'Inter, system-ui, sans-serif'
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
          ⚠️ Studio Temporary Interruption
        </div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.6rem' }}>
          Course Studio Was Interrupted
        </h2>
        <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '1.25rem' }}>
          Your course data was saved in the database. An unexpected state occurred while rendering this course studio view. You can reload the studio or navigate to the Course Catalogue.
        </p>

        {(error?.message || error?.digest) && (
          <div style={{
            fontSize: '0.78rem',
            color: '#64748b',
            background: '#f1f5f9',
            padding: '0.6rem 0.85rem',
            borderRadius: '6px',
            marginBottom: '1.5rem',
            fontFamily: 'monospace',
            wordBreak: 'break-all',
            textAlign: 'left',
          }}>
            {error?.message && !error.message.includes('Server Components render') && (
              <div style={{ color: '#b91c1c', marginBottom: '0.35rem', fontWeight: 600 }}>
                Error: {error.message}
              </div>
            )}
            {error?.digest && (
              <div>Diagnostic Digest: {error.digest}</div>
            )}
          </div>
        )}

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
            Retry Loading Studio ↻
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
            Hard Reload Page
          </button>
          <Link
            href="/admin/courses"
            style={{
              display: 'inline-block',
              padding: '0.75rem 1.5rem',
              color: '#0369a1',
              fontWeight: 600,
              fontSize: '0.9rem',
              textDecoration: 'none'
            }}
          >
            ← Return to Course Management
          </Link>
        </div>
      </div>
    </main>
  )
}
