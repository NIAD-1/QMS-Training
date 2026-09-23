'use client'

import { useState, useTransition, useMemo } from 'react'
import type { CourseAssignedLearner } from '@/modules/courses/types'
import { kickLearnerFromCourseAction } from '@/modules/admin/actions'

interface Props {
  courseId: string
  courseCode: string
  courseTitle: string
  learners: CourseAssignedLearner[]
  canEdit: boolean
}

export function AssignedLearnersClient({
  courseId,
  courseCode,
  courseTitle,
  learners,
  canEdit,
}: Props) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | string>('ALL')
  const [targetLearner, setTargetLearner] = useState<CourseAssignedLearner | null>(null)
  const [isPending, startTransition] = useTransition()
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return learners.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false
      if (!q) return true
      return (
        l.userName.toLowerCase().includes(q) ||
        l.userEmail.toLowerCase().includes(q) ||
        (l.department && l.department.toLowerCase().includes(q))
      )
    })
  }, [learners, search, statusFilter])

  function handleKickOut() {
    if (!targetLearner) return

    startTransition(async () => {
      try {
        const res = await kickLearnerFromCourseAction(courseId, targetLearner.userId)
        if (res.success) {
          setToast({
            type: 'success',
            message: `${targetLearner.userName} has been removed from this course.`,
          })
          setTargetLearner(null)
        } else {
          setToast({
            type: 'error',
            message: res.error || 'Failed to remove user from course.',
          })
        }
      } catch (err: any) {
        setToast({
          type: 'error',
          message: err?.message || 'An unexpected error occurred.',
        })
      }
    })
  }

  function formatDate(iso: string | null) {
    if (!iso) return '—'
    try {
      const d = new Date(iso)
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    } catch {
      return iso
    }
  }

  function getStatusBadgeClass(status: string) {
    switch (status) {
      case 'COMPLETED':
        return 'status-completed'
      case 'IN_PROGRESS':
        return 'status-in-progress'
      case 'OVERDUE':
        return 'status-overdue'
      default:
        return 'status-assigned'
    }
  }

  return (
    <div className="premium-editor-section" id="assigned-learners-section" style={{ marginTop: '2.5rem' }}>
      <div className="section-header-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <h2 style={{ margin: 0 }}>Enrolled & Assigned Staff</h2>
            <span style={{
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              fontSize: '0.78rem',
              fontWeight: 700,
              padding: '0.2rem 0.65rem',
              borderRadius: '999px',
            }}>
              {learners.length} Officer{learners.length !== 1 ? 's' : ''}
            </span>
          </div>
          <p style={{ margin: '0.35rem 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Review all staff assigned or self-enrolled in this course. You can kick out any officer to immediately revoke their assignment.
          </p>
        </div>
      </div>

      {toast && (
        <div
          style={{
            marginTop: '1rem',
            padding: '0.75rem 1.25rem',
            borderRadius: '8px',
            backgroundColor: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
            color: toast.type === 'success' ? '#166534' : '#991b1b',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'inherit',
              fontWeight: 700,
              fontSize: '1.1rem',
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginTop: '1.25rem',
        marginBottom: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '400px' }}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
          >
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search officer name, email, or directorate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '0.6rem 0.85rem 0.6rem 2.4rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.88rem',
              backgroundColor: '#ffffff',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {['ALL', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              style={{
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                border: '1px solid',
                cursor: 'pointer',
                borderColor: statusFilter === status ? '#0f5132' : '#e2e8f0',
                backgroundColor: statusFilter === status ? '#0f5132' : '#ffffff',
                color: statusFilter === status ? '#ffffff' : '#475569',
                transition: 'all 0.15s ease',
              }}
            >
              {status === 'ALL' ? 'All' : status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Roster Table */}
      {learners.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '3rem 1.5rem',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px dashed #cbd5e1',
          marginTop: '1rem',
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>👥</div>
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.1rem', color: '#0f172a' }}>No Officers Assigned Yet</h3>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
            Use the assignment forms above to assign this course to a department or individual staff members.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '2.5rem 1.5rem',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginTop: '1rem',
        }}>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.92rem' }}>
            No officers match your current search or filter criteria.
          </p>
        </div>
      ) : (
        <div style={{
          overflowX: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '0.85rem 1.25rem' }}>Officer</th>
                <th style={{ padding: '0.85rem 1rem' }}>Directorate / Dept</th>
                <th style={{ padding: '0.85rem 1rem' }}>Origin</th>
                <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem' }}>Assigned On</th>
                <th style={{ padding: '0.85rem 1rem' }}>Due Date</th>
                {canEdit && <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                  <td style={{ padding: '1rem 1.25rem' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{l.userName}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{l.userEmail}</div>
                  </td>
                  <td style={{ padding: '1rem 1rem', color: '#334155' }}>
                    {l.department || <span style={{ color: '#94a3b8' }}>Unassigned</span>}
                  </td>
                  <td style={{ padding: '1rem 1rem' }}>
                    {l.isSelfEnrolled ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        backgroundColor: '#fef3c7',
                        color: '#92400e',
                        fontWeight: 600,
                      }}>
                        Self-Enrolled
                      </span>
                    ) : (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        backgroundColor: '#f1f5f9',
                        color: '#475569',
                        fontWeight: 600,
                      }}>
                        Assigned by Admin
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '1rem 1rem' }}>
                    <span className={`status-pill ${getStatusBadgeClass(l.status)}`} style={{
                      display: 'inline-block',
                      padding: '0.25rem 0.6rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor:
                        l.status === 'COMPLETED' ? '#dcfce7' :
                        l.status === 'IN_PROGRESS' ? '#e0f2fe' :
                        l.status === 'OVERDUE' ? '#fee2e2' : '#f1f5f9',
                      color:
                        l.status === 'COMPLETED' ? '#15803d' :
                        l.status === 'IN_PROGRESS' ? '#0369a1' :
                        l.status === 'OVERDUE' ? '#b91c1c' : '#475569',
                    }}>
                      {l.statusLabel}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1rem', color: '#64748b', fontSize: '0.82rem' }}>
                    {formatDate(l.assignedAt)}
                  </td>
                  <td style={{ padding: '1rem 1rem', color: '#64748b', fontSize: '0.82rem' }}>
                    {formatDate(l.dueAt)}
                  </td>
                  {canEdit && (
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => setTargetLearner(l)}
                        title="Kick out / Remove this learner from course"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.38rem 0.75rem',
                          backgroundColor: '#ffffff',
                          border: '1px solid #fca5a5',
                          borderRadius: '6px',
                          color: '#dc2626',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#fef2f2'
                          e.currentTarget.style.borderColor = '#ef4444'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#ffffff'
                          e.currentTarget.style.borderColor = '#fca5a5'
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                        Kick Out
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirmation Modal */}
      {targetLearner && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            maxWidth: '480px',
            width: '100%',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: '#fee2e2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#dc2626',
                flexShrink: 0,
              }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="8.5" cy="7" r="4"></circle>
                  <line x1="18" y1="8" x2="23" y2="13"></line>
                  <line x1="23" y1="8" x2="18" y2="13"></line>
                </svg>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: 800 }}>
                  Kick Out Learner
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Revoke course access and assignment
                </span>
              </div>
            </div>

            <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.55, margin: '0 0 1.25rem 0' }}>
              Are you sure you want to remove <strong style={{ color: '#0f172a' }}>{targetLearner.userName}</strong> ({targetLearner.userEmail}) from <strong style={{ color: '#0f172a' }}>{courseTitle}</strong>?
            </p>

            <div style={{
              backgroundColor: '#fffbeb',
              border: '1px solid #fef3c7',
              borderRadius: '8px',
              padding: '0.85rem 1rem',
              marginBottom: '1.5rem',
              fontSize: '0.85rem',
              color: '#92400e',
              lineHeight: 1.45,
            }}>
              <strong>Access Notice:</strong> If this course is configured as <em>Private</em>, the officer will immediately be blocked from accessing lessons and assessments. Their assignment and records for this course will be cleared.
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setTargetLearner(null)}
                disabled={isPending}
                style={{
                  padding: '0.6rem 1.15rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: isPending ? 'not-allowed' : 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleKickOut}
                disabled={isPending}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: isPending ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 2px 4px rgba(220, 38, 38, 0.25)',
                }}
              >
                {isPending ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                      <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
                    </svg>
                    Removing...
                  </>
                ) : (
                  'Yes, Kick Out'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
