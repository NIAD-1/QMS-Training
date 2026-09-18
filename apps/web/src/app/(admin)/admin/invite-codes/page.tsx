'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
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
  const [courseId, setCourseId] = useState('')
  const [publishedCourses, setPublishedCourses] = useState<{ id: string; code: string; title: string }[]>([])
  const [newCodeCourse, setNewCodeCourse] = useState<{ code?: string; title?: string } | null>(null)

  useEffect(() => {
    loadInviteCodes()
    loadCourses()
  }, [])

  async function loadCourses() {
    try {
      const res = await fetch('/api/courses/published')
      const data = await res.json()
      if (data.courses) {
        setPublishedCourses(data.courses)
      }
    } catch (e) {
      console.warn('Failed to load courses:', e)
    }
  }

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
      if (courseId) formData.set('courseId', courseId)
      
      const result = await generateInviteCodeAction(formData)
      
      if (result.success && result.inviteCode) {
        setNewCode(result.inviteCode)
        if (result.details?.courseCode || result.details?.courseTitle) {
          setNewCodeCourse({ code: result.details.courseCode, title: result.details.courseTitle })
        } else {
          setNewCodeCourse(null)
        }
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
    <div className="admin-page" style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Top Navigation Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link
          href="/admin"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#059669', textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem' }}
        >
          ← Back to Admin
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link
            href="/admin/bulk-invite"
            style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#e2e8f0', color: '#334155', textDecoration: 'none', fontWeight: 600, fontSize: '0.85rem' }}
          >
            📨 Bulk Staff Invite
          </Link>
          <span style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#0f6c4e', color: '#fff', fontWeight: 600, fontSize: '0.85rem' }}>
            🔑 Invite Codes
          </span>
          <Link
            href="/admin/users"
            style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#e2e8f0', color: '#334155', textDecoration: 'none', fontWeight: 600, fontSize: '0.85rem' }}
          >
            👥 Staff Directory
          </Link>
        </div>
      </div>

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
              max="50000"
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

          <div>
            <label className="field-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>
              Auto-Assign Training Course
              <span style={{ display: 'block', fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>Immediately assigns to dashboard upon activation</span>
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              style={{ width: '100%', padding: '0.625rem', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.95rem' }}
            >
              <option value="">None (Account access only — assign courses later)</option>
              {publishedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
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
          <div style={{ marginTop: '1.5rem', padding: '1.25rem', backgroundColor: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '10px' }}>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#065F46', marginBottom: '0.75rem' }}>✅ Invite code generated successfully!</p>

            {newCodeCourse ? (
              <div style={{ margin: '0.5rem 0 1rem', padding: '0.55rem 0.85rem', backgroundColor: '#e0f2fe', borderRadius: '6px', border: '1px solid #bae6fd', color: '#0369a1', fontSize: '0.85rem' }}>
                🎯 <strong>Attached Training:</strong> {newCodeCourse.code} {newCodeCourse.title ? `— ${newCodeCourse.title}` : ''} (will be assigned to staff dashboard immediately upon activation)
              </div>
            ) : (
              <div style={{ margin: '0.5rem 0 1rem', padding: '0.55rem 0.85rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#475569', fontSize: '0.85rem' }}>
                ℹ️ <strong>Attached Training:</strong> None selected. Staff will only receive trainings explicitly assigned to them by an administrator.
              </div>
            )}
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <code style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669', letterSpacing: '0.1em' }}>{newCode}</code>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(newCode)}
                style={{ padding: '0.5rem 1rem', backgroundColor: 'white', border: '1px solid #059669', borderRadius: '6px', cursor: 'pointer', color: '#059669', fontWeight: 600, fontSize: '0.85rem' }}
              >
                📋 Copy Code
              </button>
            </div>

            <div style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.85rem', color: '#0369a1', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                https://qlms.netlify.app/login?invite={newCode}
              </span>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(`https://qlms.netlify.app/login?invite=${newCode}`)}
                style={{ padding: '0.4rem 0.85rem', backgroundColor: '#059669', border: 'none', borderRadius: '6px', cursor: 'pointer', color: '#ffffff', fontWeight: 600, fontSize: '0.8rem', whiteSpace: 'nowrap' }}
              >
                🔗 Copy Direct Link
              </button>
            </div>

            <p style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: '0.75rem' }}>
              Share this code or direct link with staff. It will expire after {maxUses} use(s){expiresAt ? ` or on ${new Date(expiresAt).toLocaleDateString()}` : ''}.
            </p>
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
                  <th style={{ textAlign: 'left', padding: '0.75rem', fontWeight: 600, fontSize: '0.875rem' }}>Attached Training</th>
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
                      {code.metadata?.courseCode ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.2rem 0.55rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '4px', fontSize: '0.8rem', color: '#065f46', fontWeight: 600 }}>
                          🎓 {code.metadata.courseCode}
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>None (General Access)</span>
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
