'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateUserAction } from '@/modules/users/actions'
import type { UserRole } from '@/modules/users/types'
import { NAFDAC_DIRECTORATES, formatDirectorateName } from '@/lib/constants/directorates'

export type EditableUserData = {
  id: string
  name: string
  email: string
  department: string | null
  role: string
  status: string
}

interface Props {
  user: EditableUserData
  isOpen: boolean
  onClose: () => void
}

export function EditUserModal({ user, isOpen, onClose }: Props) {
  const router = useRouter()

  const currentDept = user.department || ''
  const isPredefinedDept = NAFDAC_DIRECTORATES.includes(currentDept as any)

  const [name, setName] = useState(user.name || '')
  const [email, setEmail] = useState(user.email || '')
  const [selectedDept, setSelectedDept] = useState(
    isPredefinedDept ? currentDept : currentDept ? 'CUSTOM' : 'others'
  )
  const [customDept, setCustomDept] = useState(isPredefinedDept ? '' : currentDept)
  const [role, setRole] = useState(user.role as UserRole)
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>(
    user.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE'
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Please provide a valid staff name.')
      return
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid official email address.')
      return
    }

    setSaving(true)
    setError('')

    const finalDept =
      selectedDept === 'CUSTOM'
        ? customDept.trim() || 'General'
        : selectedDept.trim()

    try {
      const res = await updateUserAction({
        userId: user.id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department: finalDept,
        role,
        status,
      })

      if (res?.success) {
        onClose()
        router.refresh()
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update user profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          maxWidth: '520px',
          width: '100%',
          padding: '2rem',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a' }}>✏️ Edit Staff Profile & Group</h3>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.82rem', color: '#64748b' }}>
              Update staff details, role, or assign to a Directorate / Cohort group.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: 'none',
              background: '#f1f5f9',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '1.1rem',
              color: '#64748b',
            }}
          >
            ×
          </button>
        </div>

        {error && (
          <div style={{ padding: '0.75rem 1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#991b1b', fontSize: '0.85rem', marginBottom: '1rem' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Email Address */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Official Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name.surname@nafdac.gov.ng"
              style={{
                width: '100%',
                padding: '0.6rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.875rem',
                color: '#0f172a',
                outline: 'none',
              }}
            />
          </div>

          {/* Full Name */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dr. Aisha Bello"
              style={{
                width: '100%',
                padding: '0.6rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.875rem',
                color: '#0f172a',
                outline: 'none',
              }}
            />
          </div>

          {/* Directorate / Group Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
              Directorate / Training Group
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.875rem',
                color: '#0f172a',
                background: '#ffffff',
                marginBottom: selectedDept === 'CUSTOM' ? '0.5rem' : '0',
              }}
            >
              {NAFDAC_DIRECTORATES.map((dept) => (
                <option key={dept} value={dept}>
                  🏛️ {formatDirectorateName(dept)}
                </option>
              ))}
              <option value="CUSTOM">➕ Custom Training Group / Cohort...</option>
            </select>

            {selectedDept === 'CUSTOM' && (
              <input
                type="text"
                required
                value={customDept}
                onChange={(e) => setCustomDept(e.target.value)}
                placeholder="Enter custom group (e.g. Inspection Cohort A, Lagos Zonal)"
                style={{
                  width: '100%',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #0f6c4e',
                  fontSize: '0.85rem',
                  color: '#0f172a',
                  background: '#f0fdf4',
                }}
              />
            )}
          </div>

          {/* Role & Status Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
                System Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.875rem',
                  color: '#0f172a',
                  background: '#ffffff',
                }}
              >
                <option value="LEARNER">Staff (Learner)</option>
                <option value="SUPERVISOR">Training Officer (Supervisor)</option>
                <option value="AUDITOR">Auditor</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
                Account Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.875rem',
                  color: '#0f172a',
                  background: '#ffffff',
                }}
              >
                <option value="ACTIVE">🟢 Active</option>
                <option value="INACTIVE">🔴 Inactive</option>
              </select>
            </div>
          </div>

          {/* Modal Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#475569',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '8px',
                border: 'none',
                background: '#0f6c4e',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
