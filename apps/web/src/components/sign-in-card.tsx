'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { loginWithCredentialsAction, requestMagicLinkAction } from '@/modules/auth/actions'

type AuthMode = 'PASSWORD' | 'INVITE' | 'MAGIC_LINK'

export function SignInCard() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [mode, setMode] = useState<AuthMode>('PASSWORD')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const codeParam = searchParams?.get('invite') || searchParams?.get('code')
    if (codeParam) {
      setInviteCode(codeParam.toUpperCase().trim())
      setMode('INVITE')
    }
  }, [searchParams])

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const formData = new FormData()
      formData.set('email', email)
      formData.set('password', password)

      const result = await loginWithCredentialsAction(formData)

      if (result.success) {
        router.push('/dashboard')
        router.refresh()
      } else {
        setError(result.error || 'Authentication failed. Please check your credentials.')
      }
    } catch {
      setError('Unable to complete login. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const formData = new FormData()
      formData.set('email', email)
      formData.set('inviteCode', inviteCode.trim())

      const result = await loginWithCredentialsAction(formData)

      if (result.success) {
        router.push('/dashboard')
        router.refresh()
      } else {
        setError(result.error || 'Invalid or expired invite code.')
      }
    } catch {
      setError('Unable to activate invite. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleMagicLinkSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const formData = new FormData()
      formData.set('email', email)

      const result = await requestMagicLinkAction(formData)

      if (result.success) {
        setSuccess(result.message || 'Login link sent! Please check your email inbox.')
      } else {
        setError(result.error || 'Failed to send login link.')
      }
    } catch {
      setError('Unable to send login link. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Mode Navigation Tabs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '0.35rem',
        background: '#f1f5f9',
        padding: '0.3rem',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
      }}>
        <button
          type="button"
          onClick={() => { setMode('PASSWORD'); setError(''); setSuccess('') }}
          style={{
            padding: '0.55rem 0.5rem',
            borderRadius: '7px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'PASSWORD' ? '#ffffff' : 'transparent',
            color: mode === 'PASSWORD' ? '#0f5132' : '#64748b',
            boxShadow: mode === 'PASSWORD' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          🔑 Password
        </button>
        <button
          type="button"
          onClick={() => { setMode('INVITE'); setError(''); setSuccess('') }}
          style={{
            padding: '0.55rem 0.5rem',
            borderRadius: '7px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'INVITE' ? '#ffffff' : 'transparent',
            color: mode === 'INVITE' ? '#0f5132' : '#64748b',
            boxShadow: mode === 'INVITE' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          🏷️ Invite Code
        </button>
        <button
          type="button"
          onClick={() => { setMode('MAGIC_LINK'); setError(''); setSuccess('') }}
          style={{
            padding: '0.55rem 0.5rem',
            borderRadius: '7px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'MAGIC_LINK' ? '#ffffff' : 'transparent',
            color: mode === 'MAGIC_LINK' ? '#0f5132' : '#64748b',
            boxShadow: mode === 'MAGIC_LINK' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          ✉️ Email Link
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', lineHeight: 1.5 }}>
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', lineHeight: 1.5 }}>
          ✅ {success}
        </div>
      )}

      {/* ── MODE 1: PASSWORD LOGIN (DEFAULT) ── */}
      {mode === 'PASSWORD' && (
        <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label htmlFor="pass-email" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Staff Email Address
            </label>
            <input
              id="pass-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. firstname.lastname@nafdac.gov.ng"
              required
              autoComplete="email"
              disabled={loading}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.95rem',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                outline: 'none',
                width: '100%',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="pass-input" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                Password
              </label>
              <span style={{ fontSize: '0.78rem', color: '#0f5132', fontWeight: 600 }}>
                Default: <code>Nafdac@2024</code>
              </span>
            </div>
            <input
              id="pass-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              disabled={loading}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.95rem',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                outline: 'none',
                width: '100%',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.35rem',
              padding: '0.9rem 1.5rem',
              borderRadius: '8px',
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.98rem',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {loading ? 'Authenticating…' : 'Sign In to Portal'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
            <span>🔒 Session saved for 30 days</span>
            <button
              type="button"
              onClick={() => { setMode('INVITE'); setError(''); setSuccess('') }}
              style={{ background: 'none', border: 'none', color: '#0f5132', cursor: 'pointer', fontWeight: 600, padding: 0 }}
            >
              Have an invite code?
            </button>
          </div>
        </form>
      )}

      {/* ── MODE 2: INVITE CODE SIGN-IN ── */}
      {mode === 'INVITE' && (
        <form onSubmit={handleInviteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label htmlFor="invite-email" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Staff Email Address
            </label>
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. officer@nafdac.gov.ng"
              required
              autoComplete="email"
              disabled={loading}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.95rem',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                outline: 'none',
                width: '100%',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label htmlFor="invite-code" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Invite Code
            </label>
            <input
              id="invite-code"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. QMS-58E510"
              required
              autoComplete="off"
              disabled={loading}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '1rem',
                fontFamily: 'monospace',
                letterSpacing: '0.08em',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                outline: 'none',
                width: '100%',
              }}
            />
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
              Enter the invite code from your official circular or registration link.
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.35rem',
              padding: '0.9rem 1.5rem',
              borderRadius: '8px',
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.98rem',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {loading ? 'Activating Account…' : 'Activate & Enter Portal'}
          </button>
        </form>
      )}

      {/* ── MODE 3: MAGIC LINK EMAIL FALLBACK ── */}
      {mode === 'MAGIC_LINK' && (
        <form onSubmit={handleMagicLinkSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label htmlFor="magic-email" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Staff Email Address
            </label>
            <input
              id="magic-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. firstname.lastname@nafdac.gov.ng"
              required
              autoComplete="email"
              disabled={loading}
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.95rem',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                outline: 'none',
                width: '100%',
              }}
            />
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
              We will send a one-click login link directly to your inbox.
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.35rem',
              padding: '0.9rem 1.5rem',
              borderRadius: '8px',
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.98rem',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {loading ? 'Sending Secure Link…' : 'Send Login Link to Email'}
          </button>
        </form>
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
