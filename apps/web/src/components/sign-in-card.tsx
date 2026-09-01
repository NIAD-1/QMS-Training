'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { requestMagicLinkAction } from '@/modules/auth/actions'

export function SignInCard() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const codeParam = searchParams?.get('invite') || searchParams?.get('code')
    if (codeParam) {
      setInviteCode(codeParam.toUpperCase().trim())
    }
  }, [searchParams])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const formData = new FormData()
      formData.set('email', email)
      if (inviteCode.trim()) {
        formData.set('inviteCode', inviteCode.trim())
      }

      const result = await requestMagicLinkAction(formData)

      if (result.success) {
        setSuccess(result.message || 'Login link sent! Please check your inbox.')
        setEmail('')
        setInviteCode('')
      } else {
        setError(result.error || 'Failed to send login link.')
      }
    } catch (err: unknown) {
      setError('Unable to send login link. Please try again.')
      console.error('Magic link error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} id="sign-in-form" style={{
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem'
    }}>
      {error && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b' }}>
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46' }}>
          ✅ {success}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <label htmlFor="email" style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e293b' }}>
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
          autoComplete="email"
          disabled={loading}
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '0.95rem',
            color: '#0f172a',
            backgroundColor: '#ffffff',
            outline: 'none',
            transition: 'border-color 0.2s',
            width: '100%'
          }}
        />
        <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.1rem' }}>
          You can also use your staff ID or @nafdac.gov.ng email.
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="inviteCode" style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e293b' }}>
            Invite Code
          </label>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Optional</span>
        </div>
        <input
          id="inviteCode"
          type="text"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          placeholder="Enter Invite Code"
          autoComplete="off"
          disabled={loading}
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '0.95rem',
            color: '#0f172a',
            backgroundColor: '#ffffff',
            fontFamily: 'monospace',
            letterSpacing: '0.05em',
            outline: 'none',
            width: '100%'
          }}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        style={{
          marginTop: '0.5rem',
          padding: '0.95rem 1.5rem',
          borderRadius: '8px',
          backgroundColor: '#0f6c4e',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '1rem',
          border: 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.7 : 1,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem',
          transition: 'background-color 0.2s'
        }}
      >
        {loading ? (
          <>
            <span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
            Sending Link…
          </>
        ) : (
          <>Login</>
        )}
      </button>

      <div style={{ marginTop: '0.25rem', textAlign: 'center', fontSize: '0.75rem', color: '#64748b' }}>
        <span>🔒 Secure passwordless sign-in (valid 15 minutes)</span>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </form>
  )
}

