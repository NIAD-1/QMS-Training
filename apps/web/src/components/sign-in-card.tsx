'use client'

import { useState } from 'react'
import { signInWithEmailAndPassword } from 'firebase/auth'

import { auth } from '@/lib/firebase'
import { loginAction } from '@/modules/auth/actions'

export function SignInCard() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const credential = await signInWithEmailAndPassword(auth, email, password)
      const idToken = await credential.user.getIdToken()
      await loginAction(idToken)

      // Redirect via full page reload to pick up the new session
      window.location.href = '/dashboard'
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign-in failed'

      if (message.includes('invalid-credential') || message.includes('wrong-password') || message.includes('user-not-found')) {
        setError('Invalid email or password. Please try again.')
      } else if (message.includes('too-many-requests')) {
        setError('Too many attempts. Please wait a moment and try again.')
      } else {
        setError('Unable to sign in. Please contact your administrator.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="login-card" id="sign-in-form">
      <div>
        <p className="panel-label">Sign In</p>
        <h3>Access your training workspace</h3>
        <p className="login-card-copy">
          Enter your organization email and password to access your assigned training courses.
        </p>
      </div>

      {error && (
        <div className="status-pill" data-tone="warning" style={{ padding: '0.75rem 1rem', borderRadius: '12px', fontSize: '0.9rem', textTransform: 'none', letterSpacing: 'normal', fontWeight: 600 }}>
          {error}
        </div>
      )}

      <div className="field-stack">
        <span>Email Address</span>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@nafdac.gov.ng"
          required
          autoComplete="email"
          disabled={loading}
        />
      </div>

      <div className="field-stack">
        <span>Password</span>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          required
          autoComplete="current-password"
          disabled={loading}
        />
      </div>

      <button
        type="submit"
        className="button-primary login-button"
        disabled={loading}
      >
        {loading ? 'Signing in…' : 'Sign in to platform'}
      </button>
    </form>
  )
}
