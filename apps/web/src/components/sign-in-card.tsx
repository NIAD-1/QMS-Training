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
        setSuccess(result.message || 'Login link sent! Please check your email.')
        setEmail('')
        setInviteCode('')
      } else {
        setError(result.error || 'Failed to send login link.')
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign-in failed'
      setError('Unable to send login link. Please contact your administrator.')
      console.error('Magic link error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="login-card" id="sign-in-form">
      <div>
        <p className="panel-label">Passwordless Sign In</p>
        <h3>Access your training workspace</h3>
        <p className="login-card-copy">
          Enter your NAFDAC email address and we'll send you a secure login link. 
          No password required - valid for 15 minutes.
        </p>
      </div>

      {error && (
        <div className="status-pill" data-tone="warning" style={{ padding: '0.75rem 1rem', borderRadius: '12px', fontSize: '0.9rem', textTransform: 'none', letterSpacing: 'normal', fontWeight: 600, backgroundColor: '#FEF3C7', color: '#92400E' }}>
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div className="status-pill" data-tone="success" style={{ padding: '0.75rem 1rem', borderRadius: '12px', fontSize: '0.9rem', textTransform: 'none', letterSpacing: 'normal', fontWeight: 600, backgroundColor: '#D1FAE5', color: '#065F46' }}>
          ✅ {success}
        </div>
      )}

      <div className="field-stack">
        <label htmlFor="email" className="field-label">
          Official Email Address
          <span className="field-hint">Only @nafdac.gov.ng emails are accepted</span>
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@nafdac.gov.ng"
          required
          autoComplete="email"
          disabled={loading}
          pattern=".*@nafdac\\.gov\\.ng$"
          title="Please enter a valid @nafdac.gov.ng email address"
          style={{
            borderColor: error && !email ? '#DC2626' : undefined,
            backgroundColor: success ? '#F0FDF4' : undefined,
          }}
        />
      </div>

      <div className="field-stack">
        <label htmlFor="inviteCode" className="field-label">
          Invite Code (Optional)
          <span className="field-hint">Required if your department uses invite-only access</span>
        </label>
        <input
          id="inviteCode"
          type="text"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          placeholder="ABCD1234"
          autoComplete="off"
          disabled={loading}
          style={{
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontFamily: 'monospace',
          }}
        />
      </div>

      <button
        type="submit"
        className="button-primary login-button"
        disabled={loading}
        style={{
          opacity: loading ? 0.7 : 1,
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? (
          <>
            <span className="spinner" style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite', marginRight: '8px' }}></span>
            Sending Link…
          </>
        ) : (
          <>📧 Send Login Link</>
        )}
      </button>

      <div className="login-footer" style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.85rem', color: '#6B7280' }}>
        <p>🔒 Secure passwordless authentication</p>
        <p>Link expires in 15 minutes • One-time use only</p>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </form>
  )
}
