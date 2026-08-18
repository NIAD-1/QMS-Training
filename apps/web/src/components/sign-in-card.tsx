'use client'

import { useState } from 'react'
import { requestMagicLinkAction } from '@/modules/auth/actions'

export function SignInCard() {
  const [email, setEmail] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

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
    <form onSubmit={handleSubmit} className="login-card" id="sign-in-form" style={{
      width: 'min(420px, 100%)',
      background: '#ffffff',
      border: '1px solid #d1fae5',
      borderRadius: '20px',
      padding: '2.25rem 2rem',
      boxShadow: '0 20px 40px -15px rgba(5, 150, 105, 0.12), 0 0 0 1px rgba(16, 185, 129, 0.08)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '0.25rem' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#064e3b', margin: '0 0 0.35rem 0' }}>
          Sign In to NAFDAC QMS
        </h2>
        <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0, lineHeight: 1.4 }}>
          Enter your staff email to receive a instant magic link.
        </p>
      </div>

      {error && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b' }}>
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46' }}>
          ✅ {success}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="email" style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
            Official Email
          </label>
          <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>@nafdac.gov.ng</span>
        </div>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@nafdac.gov.ng"
          required
          autoComplete="email"
          disabled={loading}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            fontSize: '0.95rem',
            color: '#0f172a',
            backgroundColor: '#ffffff',
            outline: 'none',
            transition: 'all 0.2s',
            width: '100%'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="inviteCode" style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
            Invite Code
          </label>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Optional</span>
        </div>
        <input
          id="inviteCode"
          type="text"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          placeholder="e.g. DEPT1234"
          autoComplete="off"
          disabled={loading}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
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
          padding: '0.85rem 1.5rem',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
          color: '#ffffff',
          fontWeight: 600,
          fontSize: '0.95rem',
          border: 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.7 : 1,
          boxShadow: '0 4px 14px rgba(5, 150, 105, 0.25)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem'
        }}
      >
        {loading ? (
          <>
            <span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
            Sending Magic Link…
          </>
        ) : (
          <>✉️ Send Magic Link</>
        )}
      </button>

      <div style={{ marginTop: '0.25rem', textAlign: 'center', fontSize: '0.75rem', color: '#64748b' }}>
        <span>🔒 Secure passwordless sign-in (15-min single use link)</span>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </form>
  )
}

