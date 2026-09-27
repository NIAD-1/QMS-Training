'use client'

import { useState } from 'react'
import { changePasswordAction } from '@/modules/auth/actions'

export function ChangePasswordForm() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')

    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    setSaving(true)
    try {
      const formData = new FormData()
      formData.set('newPassword', newPassword)
      formData.set('confirmPassword', confirmPassword)

      const res = await changePasswordAction(formData)
      if (res.success) {
        setSuccessMsg(res.message || 'Password updated successfully!')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setErrorMsg(res.error || 'Failed to update password.')
      }
    } catch {
      setErrorMsg('An unexpected error occurred. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {successMsg && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #a7f3d0',
            color: '#166534',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          ✅ {successMsg}
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          ⚠️ {errorMsg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="new-password" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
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
            id="new-password"
            type={showPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
            disabled={saving}
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.92rem',
              outline: 'none',
              backgroundColor: '#ffffff',
              color: '#0f172a',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <label htmlFor="confirm-password" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
            Confirm New Password
          </label>
          <input
            id="confirm-password"
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            required
            disabled={saving}
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.92rem',
              outline: 'none',
              backgroundColor: '#ffffff',
              color: '#0f172a',
            }}
          />
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '0.75rem 1.5rem',
            fontSize: '0.92rem',
            fontWeight: 700,
            borderRadius: '8px',
            backgroundColor: saving ? '#94a3b8' : '#0f5132',
            color: '#ffffff',
            border: 'none',
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: '0 2px 4px rgba(15,81,50,0.2)',
          }}
        >
          {saving ? 'Updating Password…' : 'Update Password 🔒'}
        </button>
      </div>
    </form>
  )
}
