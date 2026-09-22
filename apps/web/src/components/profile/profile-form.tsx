'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateMyProfileAction } from '@/modules/users/actions'
import { NAFDAC_DIRECTORATES, DIRECTORATE_LABELS, formatDirectorateName } from '@/lib/constants/directorates'

interface Props {
  initialUser: {
    id: string
    name: string
    email: string
    department: string
    role: string
  }
}

export function ProfileForm({ initialUser }: Props) {
  const router = useRouter()

  const currentDept = initialUser.department || ''
  const isPredefinedDept = NAFDAC_DIRECTORATES.includes(currentDept as any)

  const [name, setName] = useState(initialUser.name || '')
  const [email, setEmail] = useState(initialUser.email || '')
  const [selectedDept, setSelectedDept] = useState(
    isPredefinedDept ? currentDept : currentDept ? 'CUSTOM' : 'others'
  )
  const [customDept, setCustomDept] = useState(isPredefinedDept ? '' : currentDept)
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSuccessMessage('')
    setErrorMessage('')

    const finalDept =
      selectedDept === 'CUSTOM'
        ? customDept.trim() || 'General'
        : selectedDept.trim()

    try {
      const res = await updateMyProfileAction({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department: finalDept,
      })

      if (res.success) {
        setSuccessMessage(res.message || 'Profile updated successfully!')
        router.refresh()
      } else {
        setErrorMessage(res.error || 'Failed to update profile.')
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setSaving(false)
    }
  }

  const effectiveDept = selectedDept === 'CUSTOM' ? (customDept.trim() || 'General') : selectedDept

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {successMessage && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: '10px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #a7f3d0',
            color: '#166534',
            fontSize: '0.9rem',
            lineHeight: '1.5',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.6rem',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>✅</span>
          <div>
            <strong>Success: </strong> {successMessage}
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: '10px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '0.9rem',
            lineHeight: '1.5',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.6rem',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>⚠️</span>
          <div>
            <strong>Error: </strong> {errorMessage}
          </div>
        </div>
      )}

      {/* Live Certificate Impact Preview Box */}
      <div
        style={{
          background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
          border: '1px solid #bbf7d0',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.3rem' }}>🎓</span>
          <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#065f46', fontWeight: 700 }}>
            Live Certificate Endorsement Preview
          </h4>
        </div>
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', lineHeight: '1.5' }}>
          Updating your profile immediately updates all your verified completion certificates, institutional compliance records, and audit logs. Your certificates will be signed and presented as:
        </p>
        <div
          style={{
            marginTop: '0.25rem',
            padding: '0.65rem 1rem',
            background: '#ffffff',
            borderRadius: '8px',
            border: '1px dashed #059669',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div>
            <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, display: 'block' }}>
              Certified Officer Name
            </span>
            <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f5132' }}>
              {name.trim() || 'Your Full Name'}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, display: 'block' }}>
              Assigned Directorate
            </span>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
              {formatDirectorateName(effectiveDept)}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
        {/* Full Name */}
        <div className="field-stack">
          <label htmlFor="profile-name" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
            Official Full Name <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <input
            id="profile-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Dr. Fatima Abdullahi or Pharm. Chika Okonkwo"
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.9rem',
              color: '#0f172a',
              outline: 'none',
            }}
          />
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
            Include any professional titles or suffixes. This exact name appears on your official certificate of completion.
          </span>
        </div>

        {/* Email Address */}
        <div className="field-stack">
          <label htmlFor="profile-email" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
            Official Email Address <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <input
            id="profile-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name.surname@nafdac.gov.ng"
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.9rem',
              color: '#0f172a',
              outline: 'none',
            }}
          />
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
            All course assignments, password resets, and certificate download receipts will be sent to this email.
          </span>
        </div>
      </div>

      {/* Directorate / Department */}
      <div className="field-stack">
        <label htmlFor="profile-dept" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
          NAFDAC Directorate / Department <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <select
          id="profile-dept"
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          style={{
            padding: '0.65rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '0.9rem',
            color: '#0f172a',
            background: '#ffffff',
            outline: 'none',
          }}
        >
          {NAFDAC_DIRECTORATES.map((deptCode) => (
            <option key={deptCode} value={deptCode}>
              {DIRECTORATE_LABELS[deptCode] || deptCode}
            </option>
          ))}
          <option value="CUSTOM">Custom / Other Directorate...</option>
        </select>
        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
          Select the directorate where you currently serve. Your department compliance records are tallied under this selection.
        </span>
      </div>

      {selectedDept === 'CUSTOM' && (
        <div className="field-stack" style={{ animation: 'fadeIn 0.2s ease' }}>
          <label htmlFor="custom-dept" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>
            Specify Custom Directorate or Special Unit
          </label>
          <input
            id="custom-dept"
            type="text"
            value={customDept}
            onChange={(e) => setCustomDept(e.target.value)}
            placeholder="e.g. Special Investigation Branch or Zonal Office"
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.9rem',
              color: '#0f172a',
              outline: 'none',
            }}
          />
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="submit"
          disabled={saving}
          className="button-primary"
          style={{
            padding: '0.75rem 1.75rem',
            fontSize: '0.95rem',
            fontWeight: 700,
            borderRadius: '8px',
            background: saving ? '#94a3b8' : '#0f6c4e',
            color: '#ffffff',
            border: 'none',
            cursor: saving ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 2px 4px rgba(15,108,78,0.2)',
          }}
        >
          {saving ? '⏳ Saving Changes...' : '💾 Save Profile Changes'}
        </button>

        <button
          type="button"
          onClick={() => {
            setName(initialUser.name || '')
            setEmail(initialUser.email || '')
            setSelectedDept(isPredefinedDept ? currentDept : currentDept ? 'CUSTOM' : 'others')
            setCustomDept(isPredefinedDept ? '' : currentDept)
            setSuccessMessage('')
            setErrorMessage('')
          }}
          style={{
            padding: '0.75rem 1.25rem',
            fontSize: '0.88rem',
            fontWeight: 600,
            borderRadius: '8px',
            background: 'transparent',
            color: '#64748b',
            border: '1px solid #cbd5e1',
            cursor: 'pointer',
          }}
        >
          Reset to Saved
        </button>
      </div>
    </form>
  )
}
