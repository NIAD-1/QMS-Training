'use client'

import { useState, useEffect } from 'react'
import { generateInviteCodeAction, listInviteCodesAction, revokeInviteCodeAction } from '@/modules/auth/actions'

export default function InviteCodesPage() {
  const [inviteCodes, setInviteCodes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [newCode, setNewCode] = useState('')
  
  // Form state
  const [maxUses, setMaxUses] = useState(1)
  const [expiresAt, setExpiresAt] = useState('')
  const [department, setDepartment] = useState('')
  const [role, setRole] = useState('LEARNER')

  useEffect(() => {
    loadInviteCodes()
  }, [])

  async function loadInviteCodes() {
    setLoading(true)
    try {
      const result = await listInviteCodesAction()
      if (result.success && result.inviteCodes) {
        setInviteCodes(result.inviteCodes)
      }
    } catch (error) {
      console.error('Failed to load invite codes:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setGenerating(true)
    
    try {
      const formData = new FormData()
      formData.set('maxUses', maxUses.toString())
      if (expiresAt) formData.set('expiresAt', expiresAt)
      if (department) formData.set('department', department)
      if (role) formData.set('role', role)
      
      const result = await generateInviteCodeAction(formData)
      
      if (result.success && result.inviteCode) {
        setNewCode(result.inviteCode)
        await loadInviteCodes()
      } else {
        alert(result.error || 'Failed to generate invite code')
      }
    } catch (error) {
      console.error('Generate error:', error)
      alert('Failed to generate invite code')
    } finally {
      setGenerating(false)
    }
  }

  async function handleRevoke(code: string) {
    if (!confirm(`Are you sure you want to revoke invite code ${code}?`)) {
      return
    }
    
    try {
      const result = await revokeInviteCodeAction(code)
      if (result.success) {
        await loadInviteCodes()
      } else {
        alert(result.error || 'Failed to revoke invite code')
      }
    } catch (error) {
      console.error('Revoke error:', error)
      alert('Failed to revoke invite code')
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>🔑 Invite Codes Management</h1>
          <p style={{ color: '#6B7280' }}>Generate and manage invite codes for staff access control</p>
        </div>
      </header>

      {/* Generate New Code Form */}
      <section className="admin-section" style={{ backgroundColor: 'white', borderRadius: '12px', padding: '1.5rem', marginBottom: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Generate New Invite Code</h2>
        
        <form onSubmit={handleGenerate} style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <div>
            <label className="field-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>
              Max Uses
              <span style={{ display: 'block', fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>How many times can this code be used?</span>
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={maxUses}
              onChange={(e) => setMaxUses(parseInt(e.target.value) || 1)}
              style={{ width: '100%', padding: '0.625rem', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.95rem' }}
              required
            />
          </div>

          <div>
            <label className="field-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>
              Expiration Date
              <span style={{ display: 'block', fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>Optional - leave empty for no expiry</span>
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              style={{ width: '100%', padding: '0.625rem', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.95rem' }}
            />
          </div>

          <div>
            <label className="field-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>
              Target Department
              <span style={{ display: 'block', fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>Optional metadata</span>
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., Registration, Enforcement"
              style={{ width: '100%', padding: '0.625rem', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.95rem' }}
            />
          </div>

          <div>
            <label className="field-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>
              Default Role
              <span style={{ display: 'block', fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>Role assigned on first login</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              style={{ width: '100%', padding: '0.625rem', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.95rem' }}
            >
              <option value="LEARNER">Learner</option>
              <option value="SUPERVISOR">Supervisor</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="submit"
              disabled={generating}
              className="button-primary"
              style={{ padding: '0.75rem 1.5rem', opacity: generating ? 0.7 : 1, cursor: generating ? 'not-allowed' : 'pointer' }}
            >
              {generating ? 'Generating...' : '✨ Generate Invite Code'}
            </button>
          </div>
        </form>

        {newCode && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '8px' }}>
            <p style={{ fontSize: '0.875rem', color: '#065F46', marginBottom: '0.5rem' }}>✅ Invite code generated successfully!</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <code style={{ fontSize: '1.5rem', fontWeight: 700, color: '#059669', letterSpacing: '0.1em' }}>{newCode}</code>
              <button
                onClick={() => navigator.clipboard.writeText(newCode)}
                style={{ padding: '0.5rem 1rem', backgroundColor: 'white', border: '1px solid #059669', borderRadius: '6px', cursor: 'pointer', color: '#059669' }}
              >
                📋 Copy
              </button>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.5rem' }}>Share this code with the intended user(s). It will expire after {maxUses} use(s){expiresAt ? ` or on ${new Date(expiresAt).toLocaleDateString()}` : ''}.</p>
          </div>
        )}
      </section>

      {/* Active Invite Codes List */}
      <section className="admin-section" style={{ backgroundColor: 'white', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Active Invite Codes</h2>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>Loading...</div>
        ) : inviteCodes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
            <p>No active invite codes found.</p>
            <p style={{ fontSize: '0.875rem' }}>Generate your first invite code above.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #E5E7EB' }}>
                  <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Code</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Uses</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Department</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Expires</th>
                  <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Created</th>
                  <th style={{ textAlign: 'right', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inviteCodes.map((code) => (
                  <tr key={code.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <code style={{ fontSize: '0.95rem', fontWeight: 600, color: '#007bff', letterSpacing: '0.05em' }}>{code.code}</code>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ fontSize: '0.875rem' }}>{code.currentUses} / {code.maxUses}</span>
                      {code.currentUses >= code.maxUses && (
                        <span style={{ display: 'block', fontSize: '0.75rem', color: '#DC2626' }}>⚠️ Max reached</span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      {code.metadata?.department || '-'}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      {code.expiresAt ? (
                        <span style={{ fontSize: '0.875rem', color: new Date(code.expiresAt) < new Date() ? '#DC2626' : '#6B7280' }}>
                          {new Date(code.expiresAt).toLocaleDateString()}
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.875rem', color: '#059669' }}>Never</span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ fontSize: '0.875rem', color: '#6B7280' }}>{new Date(code.createdAt).toLocaleDateString()}</span>
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      <button
                        onClick={() => handleRevoke(code.code)}
                        disabled={code.currentUses >= code.maxUses}
                        style={{ 
                          padding: '0.5rem 0.75rem', 
                          backgroundColor: code.currentUses >= code.maxUses ? '#F3F4F6' : '#FEF2F2', 
                          border: 'none', 
                          borderRadius: '6px', 
                          cursor: code.currentUses >= code.maxUses ? 'not-allowed' : 'pointer',
                          color: code.currentUses >= code.maxUses ? '#9CA3AF' : '#DC2626',
                          fontSize: '0.875rem'
                        }}
                        title={code.currentUses >= code.maxUses ? 'Already expired' : 'Revoke this code'}
                      >
                        🚫 Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
