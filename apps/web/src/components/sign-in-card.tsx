'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  verifyInviteCodeAction,
  activateStaffAccountWithPasswordAction,
  loginWithPasswordAction,
  requestMagicLinkAction,
} from '@/modules/auth/actions'
import { NAFDAC_DIRECTORATES, DIRECTORATE_LABELS } from '@/lib/constants/directorates'

type AuthTab = 'INVITE' | 'PASSWORD' | 'FORGOT_PASSWORD'
type InviteStep = 'VERIFY_CODE' | 'SET_PASSWORD' | 'SUCCESS'

export function SignInCard() {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Default to PASSWORD tab so assigned staff can log in immediately with email & default password
  const [tab, setTab] = useState<AuthTab>('PASSWORD')
  const [inviteStep, setInviteStep] = useState<InviteStep>('VERIFY_CODE')

  // Form states
  const [email, setEmail] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [fullName, setFullName] = useState('')
  const [department, setDepartment] = useState('')
  const [customDepartment, setCustomDepartment] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Status states
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(false)

  // Auto-detect invite code or email from URL
  useEffect(() => {
    const codeParam = searchParams?.get('invite') || searchParams?.get('code')
    const emailParam = searchParams?.get('email')
    const activatedParam = searchParams?.get('activated')
    const tabParam = searchParams?.get('tab')

    if (codeParam) {
      setInviteCode(codeParam.toUpperCase().trim())
      setTab('INVITE')
    } else if (tabParam === 'invite') {
      setTab('INVITE')
    } else {
      setTab('PASSWORD')
    }

    if (emailParam) {
      setEmail(emailParam.toLowerCase().trim())
    }
    if (activatedParam === '1' || activatedParam === 'true') {
      setTab('PASSWORD')
      setSuccessMsg('Your account is activated! Please sign in with the password you created.')
    }
  }, [searchParams])

  // ── 1. Verify Invite Code (Step 1 of Activation) ──
  async function handleVerifyInvite(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setLoading(true)

    try {
      const res = await verifyInviteCodeAction(inviteCode, email)
      if (res.success) {
        if (!fullName && email.includes('@')) {
          const prefix = email.split('@')[0]
          const guessedName = prefix.replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
          setFullName(guessedName)
        }
        if (!department && res.department) {
          setDepartment(res.department)
        }
        setInviteStep('SET_PASSWORD')
      } else {
        setError(res.error || 'Invalid or expired invite code.')
        if (res.alreadyActivated) {
          // Switch to password tab after short notice
          setTimeout(() => {
            setTab('PASSWORD')
            setError('')
            setSuccessMsg('Your account is already active. Please enter your password to sign in.')
          }, 1500)
        }
      }
    } catch {
      setError('Unable to verify invite code. Please check your internet connection.')
    } finally {
      setLoading(false)
    }
  }

  // ── 2. Create Password & Activate (Step 2 of Activation) ──
  async function handleActivateWithPassword(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (!fullName.trim()) {
      setError('Please enter your full name (with official title).')
      return
    }
    if (!department) {
      setError('Please select your Directorate.')
      return
    }
    if ((department === 'others' || department === 'Other / Specific Unit') && !customDepartment.trim()) {
      setError('Please specify your Directorate or Department unit.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (!/[A-Z]/.test(password)) {
      setError('Password must contain at least one uppercase letter (A-Z).')
      return
    }
    if (!/[0-9]/.test(password)) {
      setError('Password must contain at least one number (0-9).')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your password.')
      return
    }

    setLoading(true)

    try {
      const isOther = department === 'others' || department === 'Other / Specific Unit'
      const chosenDept = isOther ? customDepartment.trim() : department
      const formData = new FormData()
      formData.set('email', email)
      formData.set('inviteCode', inviteCode)
      formData.set('name', fullName.trim())
      formData.set('department', chosenDept)
      formData.set('password', password)
      formData.set('confirmPassword', confirmPassword)

      const res = await activateStaffAccountWithPasswordAction(formData)
      if (res.success) {
        setInviteStep('SUCCESS')
        setSuccessMsg(res.message || 'Account activated successfully!')
      } else {
        setError(res.error || 'Failed to activate account. Please try again.')
      }
    } catch {
      setError('An error occurred during account activation. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── 3. Returning Staff: Login with Password ──
  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setLoading(true)

    try {
      const formData = new FormData()
      formData.set('email', email)
      formData.set('password', password)

      const res = await loginWithPasswordAction(formData)
      if (res.success) {
        router.push('/dashboard')
        router.refresh()
      } else {
        setError(res.error || 'Login failed. Please check your password.')
        if (res.requiresInvite) {
          // Allow switching directly to activation tab
        }
      }
    } catch {
      setError('A system update was recently deployed. Please refresh your browser (Cmd + Shift + R) and try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── 4. Self-Service Forgot Password (Magic Link) ──
  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setLoading(true)

    try {
      const formData = new FormData()
      formData.set('email', email)
      const res = await requestMagicLinkAction(formData)
      if (res.success) {
        setSuccessMsg(res.message || `A secure login link has been sent to ${email}. Please check your inbox.`)
      } else {
        setError(res.error || 'Failed to send login link.')
      }
    } catch {
      setError('Unable to send password reset link. Please check your internet connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* ── Main Tab Navigation ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr',
          gap: '0.35rem',
          backgroundColor: '#f1f5f9',
          padding: '0.3rem',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setTab('PASSWORD')
            setError('')
            setSuccessMsg('')
          }}
          style={{
            padding: '0.65rem 0.5rem',
            borderRadius: '8px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 800,
            cursor: 'pointer',
            backgroundColor: tab === 'PASSWORD' ? '#0f5132' : 'transparent',
            color: tab === 'PASSWORD' ? '#ffffff' : '#475569',
            boxShadow: tab === 'PASSWORD' ? '0 2px 6px rgba(15, 81, 50, 0.2)' : 'none',
            transition: 'all 0.15s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.35rem',
          }}
        >
          <span>🔑</span> Password Sign-In
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('INVITE')
            setError('')
            setSuccessMsg('')
          }}
          style={{
            padding: '0.65rem 0.5rem',
            borderRadius: '8px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 800,
            cursor: 'pointer',
            backgroundColor: tab === 'INVITE' ? '#0f5132' : 'transparent',
            color: tab === 'INVITE' ? '#ffffff' : '#475569',
            boxShadow: tab === 'INVITE' ? '0 2px 6px rgba(15, 81, 50, 0.2)' : 'none',
            transition: 'all 0.15s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.35rem',
          }}
        >
          <span>🏷️</span> Invite Code Activation
        </button>
      </div>

      {/* ── Alerts ── */}
      {error && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: 600,
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            lineHeight: 1.5,
          }}
        >
          ⚠️ {error}
          {error.includes('Invite Code') && tab === 'PASSWORD' && (
            <div style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => {
                  setTab('INVITE')
                  setError('')
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0f5132',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                Click here to activate with your Invite Code →
              </button>
            </div>
          )}
        </div>
      )}

      {successMsg && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: 600,
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            lineHeight: 1.5,
          }}
        >
          ✅ {successMsg}
        </div>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* TAB 1: INVITE CODE FIRST ACTIVATION                        */}
      {/* ────────────────────────────────────────────────────────── */}
      {tab === 'INVITE' && (
        <>
          {/* STEP 1: Enter Invite Code & Email */}
          {inviteStep === 'VERIFY_CODE' && (
            <form onSubmit={handleVerifyInvite} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', padding: '0.75rem 0.9rem', borderRadius: '8px', fontSize: '0.8rem', color: '#166534', lineHeight: 1.45 }}>
                <strong>Official Staff Onboarding:</strong> Enter the Invite Code issued by your training coordinator to verify your access and set your password.
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label htmlFor="inv-code" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                  Official Invite Code
                </label>
                <input
                  id="inv-code"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase().trim())}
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
                    textTransform: 'uppercase',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label htmlFor="inv-email" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                  Staff Email Address
                </label>
                <input
                  id="inv-email"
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
                  boxShadow: '0 2px 6px rgba(15, 81, 50, 0.2)',
                }}
              >
                {loading ? 'Verifying Invite Code…' : 'Verify Invite Code →'}
              </button>

              <div style={{ textAlign: 'center', marginTop: '0.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Already activated your account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('PASSWORD')
                      setError('')
                      setSuccessMsg('')
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#0f5132',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Log In with Password
                  </button>
                </span>
              </div>
            </form>
          )}

          {/* STEP 2: Create Password */}
          {inviteStep === 'SET_PASSWORD' && (
            <form onSubmit={handleActivateWithPassword} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', padding: '0.85rem 1rem', borderRadius: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Staff Email:</span>
                  <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{email}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Invite Code:</span>
                  <span style={{ fontSize: '0.78rem', color: '#0f5132', backgroundColor: '#eaf5ee', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: 800 }}>
                    ✓ {inviteCode}
                  </span>
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  Complete Profile & Set Password
                </h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
                  Confirm your official details and create a password to access your NAFDAC training.
                </p>
              </div>

              {/* Full Name */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label htmlFor="full-name" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                  Full Name (with official title) <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. Ngozi Okonjo or Ahmad Ibrahim"
                  required
                  autoComplete="name"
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

              {/* Directorate Dropdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <label htmlFor="user-dept" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                  NAFDAC Directorate / Department <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  id="user-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  required
                  disabled={loading}
                  style={{
                    padding: '0.8rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.92rem',
                    backgroundColor: '#ffffff',
                    color: '#0f172a',
                    outline: 'none',
                    width: '100%',
                    cursor: 'pointer',
                  }}
                >
                  <option value="" disabled>-- Select Your Directorate --</option>
                  {NAFDAC_DIRECTORATES.map((d) => (
                    <option key={d} value={d}>
                      {DIRECTORATE_LABELS[d] || d}
                    </option>
                  ))}
                </select>
              </div>

              {(department === 'others' || department === 'Other / Specific Unit') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label htmlFor="custom-dept" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                    Specify Directorate / Unit Name <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    id="custom-dept"
                    type="text"
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    placeholder="e.g. North-Central Zonal Office / Lagos Port Unit"
                    required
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
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="create-pass" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                    New Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ background: 'none', border: 'none', color: '#0f5132', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="create-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  autoComplete="new-password"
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
                <label htmlFor="confirm-pass" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                  Confirm Password
                </label>
                <input
                  id="confirm-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password to confirm"
                  required
                  autoComplete="new-password"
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

              {/* Real-time Password Entropy Checklist */}
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.75rem 0.9rem', fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <span style={{ fontWeight: 700, color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.1rem' }}>Password Requirements:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: password.length >= 8 ? '#059669' : '#64748b', fontWeight: password.length >= 8 ? 700 : 500 }}>
                  <span style={{ fontSize: '0.85rem' }}>{password.length >= 8 ? '✓' : '•'}</span>
                  <span>At least 8 characters</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: /[A-Z]/.test(password) ? '#059669' : '#64748b', fontWeight: /[A-Z]/.test(password) ? 700 : 500 }}>
                  <span style={{ fontSize: '0.85rem' }}>{/[A-Z]/.test(password) ? '✓' : '•'}</span>
                  <span>At least one uppercase letter (A-Z)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: /[0-9]/.test(password) ? '#059669' : '#64748b', fontWeight: /[0-9]/.test(password) ? 700 : 500 }}>
                  <span style={{ fontSize: '0.85rem' }}>{/[0-9]/.test(password) ? '✓' : '•'}</span>
                  <span>At least one number (0-9)</span>
                </div>
                {confirmPassword.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: password === confirmPassword ? '#059669' : '#dc2626', fontWeight: password === confirmPassword ? 700 : 500 }}>
                    <span style={{ fontSize: '0.85rem' }}>{password === confirmPassword ? '✓' : '✗'}</span>
                    <span>{password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}</span>
                  </div>
                )}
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
                  boxShadow: '0 2px 6px rgba(15, 81, 50, 0.2)',
                }}
              >
                {loading ? 'Setting Password & Activating…' : 'Set Password & Activate Account 🔒'}
              </button>

              <button
                type="button"
                onClick={() => setInviteStep('VERIFY_CODE')}
                disabled={loading}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                ← Change Email or Invite Code
              </button>
            </form>
          )}

          {/* STEP 3: Activation Success Confirmation */}
          {inviteStep === 'SUCCESS' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', textAlign: 'center', padding: '1rem 0' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  color: '#0f5132',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2rem',
                  margin: '0 auto',
                  border: '2px solid #86efac',
                }}
              >
                ✓
              </div>

              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
                  Account Activated Successfully!
                </h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
                  A confirmation notification and access link has been dispatched to your email (<strong>{email}</strong>). Your permanent password is now active.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    router.push('/dashboard')
                    router.refresh()
                  }}
                  style={{
                    padding: '0.9rem 1.5rem',
                    borderRadius: '8px',
                    backgroundColor: '#0f5132',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(15, 81, 50, 0.2)',
                  }}
                >
                  Enter Academy Dashboard →
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTab('PASSWORD')
                    setPassword('')
                    setConfirmPassword('')
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    color: '#0f5132',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer',
                  }}
                >
                  Log In With Your Password 🔑
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* TAB 2: STAFF PASSWORD SIGN-IN (RETURNING ACTIVATED STAFF)   */}
      {/* ────────────────────────────────────────────────────────── */}
      {tab === 'PASSWORD' && (
        <form onSubmit={handlePasswordLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label htmlFor="login-email" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Staff Email Address
            </label>
            <input
              id="login-email"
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="login-password" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                Your Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ background: 'none', border: 'none', color: '#0f5132', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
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
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
              <button
                type="button"
                onClick={() => {
                  setError('')
                  setSuccessMsg('')
                  setTab('FORGOT_PASSWORD')
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0f5132',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'underline',
                }}
              >
                Forgot your password?
              </button>
            </div>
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
              boxShadow: '0 2px 6px rgba(15, 81, 50, 0.2)',
            }}
          >
            {loading ? 'Authenticating…' : 'Sign In with Password'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
            <span>🔒 Session saved for 30 days</span>
            <button
              type="button"
              onClick={() => {
                setTab('INVITE')
                setInviteStep('VERIFY_CODE')
                setError('')
                setSuccessMsg('')
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#0f5132',
                cursor: 'pointer',
                fontWeight: 700,
                padding: 0,
              }}
            >
              Activate with Invite Code →
            </button>
          </div>
        </form>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* TAB 3: SELF-SERVICE FORGOT PASSWORD                         */}
      {/* ────────────────────────────────────────────────────────── */}
      {tab === 'FORGOT_PASSWORD' && (
        <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '8px',
            padding: '0.85rem 1rem',
            fontSize: '0.84rem',
            color: '#166534',
            lineHeight: 1.5,
          }}>
            🔐 <strong>Self-Service Password Reset:</strong> Enter your official NAFDAC email address below. We will send a secure one-time login link directly to your inbox so you can access your account and reset your password.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label htmlFor="forgot-email" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Official NAFDAC Email Address
            </label>
            <input
              id="forgot-email"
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
              boxShadow: '0 2px 6px rgba(15, 81, 50, 0.2)',
            }}
          >
            {loading ? 'Sending Link…' : '📧 Send Password Reset Link'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '0.82rem', marginTop: '0.4rem' }}>
            <button
              type="button"
              onClick={() => {
                setTab('PASSWORD')
                setError('')
                setSuccessMsg('')
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                fontWeight: 600,
                padding: '0.25rem 0.5rem',
                textDecoration: 'underline',
              }}
            >
              ← Back to Password Sign-In
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
