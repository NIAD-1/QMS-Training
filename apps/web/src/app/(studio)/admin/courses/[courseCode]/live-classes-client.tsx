'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { TrainingSession, SessionAccessRequest } from '@/modules/live-training/types'
import {
  createTrainingSessionAction,
  attachSessionRecordingAction,
  approveSessionAccessAction,
  rejectSessionAccessAction,
  startLiveSessionAndNotifyAction,
} from '@/modules/live-training/actions'

type StaffMember = {
  id: string
  name: string
  email: string
  department: string | null
}

type Props = {
  courseId: string
  courseCode: string
  courseTitle: string
  canEdit: boolean
  sessions: TrainingSession[]
  accessRequests: SessionAccessRequest[]
  allStaff?: StaffMember[]
}

export function LiveClassesClient({
  courseId,
  courseCode,
  courseTitle,
  canEdit,
  sessions = [],
  accessRequests: initialRequests = [],
  allStaff = [],
}: Props) {
  const safeSessions = Array.isArray(sessions) ? sessions : []
  const [showScheduleForm, setShowScheduleForm] = useState(false)
  const [selectedVisibility, setSelectedVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [deliveryMode, setDeliveryMode] = useState<'WEBRTC' | 'TEAMS' | 'STREAM'>('WEBRTC')
  const [accessRequests, setAccessRequests] = useState<SessionAccessRequest[]>(Array.isArray(initialRequests) ? initialRequests : [])
  const [editingRecordingId, setEditingRecordingId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const [startingSessionId, setStartingSessionId] = useState<string | null>(null)
  const [previewSessionId, setPreviewSessionId] = useState<string | null>(null)
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null)
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null)

  function handleCopyCode(code: string, sessionId: string) {
    navigator.clipboard.writeText(code)
    setCopiedCodeId(sessionId)
    setTimeout(() => setCopiedCodeId(null), 2500)
  }

  function handleCopyLink(sessionId: string) {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const link = `${origin}/dashboard/live/${sessionId}`
    navigator.clipboard.writeText(link)
    setCopiedLinkId(sessionId)
    setTimeout(() => setCopiedLinkId(null), 2500)
  }

  function handleApprove(requestId: string, traineeName: string) {
    setStatusMessage(null)
    startTransition(async () => {
      const res = await approveSessionAccessAction(requestId)
      if (res.success) {
        setAccessRequests((prev) => prev.filter((r) => r.id !== requestId))
        setStatusMessage({ type: 'success', text: `Access approved for ${traineeName}. Invitation dispatched!` })
      } else {
        setStatusMessage({ type: 'error', text: res.message || 'Failed to approve request.' })
      }
    })
  }

  function handleReject(requestId: string) {
    setStatusMessage(null)
    startTransition(async () => {
      const res = await rejectSessionAccessAction(requestId)
      if (res.success) {
        setAccessRequests((prev) => prev.filter((r) => r.id !== requestId))
        setStatusMessage({ type: 'success', text: 'Request declined.' })
      } else {
        setStatusMessage({ type: 'error', text: res.message || 'Failed to decline request.' })
      }
    })
  }

  function handleStartMeeting(sessionId: string) {
    setStatusMessage(null)
    setStartingSessionId(sessionId)
    startTransition(async () => {
      try {
        const res = await startLiveSessionAndNotifyAction(sessionId)
        if (res.success) {
          setStatusMessage({ type: 'success', text: res.message || 'Meeting started! Participants pinged.' })
          if (res.classroomUrl) {
            window.open(res.classroomUrl, '_blank')
          }
        } else {
          setStatusMessage({ type: 'error', text: res.message || 'Failed to start meeting.' })
        }
      } catch (err: any) {
        setStatusMessage({ type: 'error', text: err?.message || 'Error starting meeting.' })
      } finally {
        setStartingSessionId(null)
      }
    })
  }

  return (
    <div id="live-classes-section" className="premium-editor-section" style={{ borderLeft: '4px solid #0f5132' }}>
      <div className="section-header-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            
            <h2 style={{ margin: 0 }}>Live Classes &amp; Virtual Webinars</h2>
          </div>
          <p style={{ margin: '0.35rem 0 0 0' }}>
            Schedule and manage live interactive webinars, Q&amp;A sessions, and access permissions for <strong>{courseTitle}</strong>.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowScheduleForm(!showScheduleForm)}
            className="premium-btn-primary"
            style={{
              backgroundColor: showScheduleForm ? '#475569' : '#0f5132',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.25rem',
              fontSize: '0.9rem',
            }}
          >
            {showScheduleForm ? 'Close Form' : '+ Schedule Live Class'}
          </button>
        )}
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            margin: '1rem 0',
            fontSize: '0.88rem',
            fontWeight: 600,
            background: statusMessage.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: statusMessage.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${statusMessage.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          {statusMessage.text}
        </div>
      )}

      {/* ── PENDING ACCESS REQUESTS BANNER ── */}
      {accessRequests.length > 0 && (
        <div style={{ margin: '1.5rem 0', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#92400e' }}>
                Pending Trainee Access Requests ({accessRequests.length})
              </h3>
            </div>
            <span style={{ fontSize: '0.78rem', backgroundColor: '#fef3c7', color: '#b45309', padding: '0.2rem 0.6rem', borderRadius: '6px', fontWeight: 700 }}>
              Requires Author Approval
            </span>
          </div>
          <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#78350f', lineHeight: 1.5 }}>
            The following officers requested access to private sessions of this course. Approving will issue them a private invite pass and send them an instant notification.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {accessRequests.map((req) => (
              <div
                key={req.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#ffffff',
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #fef3c7',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>
                    {req.user?.name || 'Officer'} <span style={{ fontWeight: 500, color: '#64748b', fontSize: '0.82rem' }}>({req.user?.email || 'N/A'})</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
                    {req.user?.department ? `Department: ${req.user.department} • ` : ''}
                    Target Session: <strong>{req.session?.title || 'Private Session'}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleApprove(req.id, req.user?.name || 'Officer')}
                    style={{
                      backgroundColor: '#059669',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.45rem 0.9rem',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: isPending ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    Approve Access
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleReject(req.id)}
                    style={{
                      backgroundColor: '#f1f5f9',
                      color: '#64748b',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '0.45rem 0.75rem',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      cursor: isPending ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── SCHEDULE NEW LIVE CLASS FORM ── */}
      {showScheduleForm && canEdit && (
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '1.75rem', margin: '1.5rem 0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <span style={{ backgroundColor: '#ecfdf5', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
              NEW WEBINAR
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0.35rem 0 0.15rem 0' }}>
              Schedule Session for {courseCode}
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
              This live session will be attached to <em>{courseTitle}</em>.
            </p>
          </div>

          <form
            action={async (formData: FormData) => {
              await createTrainingSessionAction(courseId, formData)
              setShowScheduleForm(false)
            }}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}
          >
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Session Title *
              </label>
              <input
                name="title"
                required
                placeholder="e.g. Masterclass: QMS Standard Operating Procedures & Internal Audit"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Lead Trainer / Host Name
              </label>
              <input
                name="organizerName"
                placeholder="e.g. Pharm. Dr. A. Bello (QMS Lead)"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Timezone
              </label>
              <input
                name="timezone"
                defaultValue="Africa/Lagos"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', backgroundColor: '#f1f5f9' }}
                readOnly
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Start Date &amp; Time *
              </label>
              <input
                name="startsAt"
                type="datetime-local"
                required
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Expected End Time
              </label>
              <input
                name="endsAt"
                type="datetime-local"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            {/* Delivery Mode */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                Delivery Platform
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                <label
                  style={{
                    padding: '0.85rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${deliveryMode === 'WEBRTC' ? '#0f5132' : '#cbd5e1'}`,
                    backgroundColor: deliveryMode === 'WEBRTC' ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                  }}
                >
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="WEBRTC"
                    checked={deliveryMode === 'WEBRTC'}
                    onChange={() => setDeliveryMode('WEBRTC')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>NAFDAC WebRTC Room</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Instant in-browser encrypted room</div>
                  </div>
                </label>

                <label
                  style={{
                    padding: '0.85rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${deliveryMode === 'TEAMS' ? '#0f5132' : '#cbd5e1'}`,
                    backgroundColor: deliveryMode === 'TEAMS' ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                  }}
                >
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="TEAMS"
                    checked={deliveryMode === 'TEAMS'}
                    onChange={() => setDeliveryMode('TEAMS')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Microsoft Teams</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Official Gov Teams link</div>
                  </div>
                </label>

                <label
                  style={{
                    padding: '0.85rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${deliveryMode === 'STREAM' ? '#0f5132' : '#cbd5e1'}`,
                    backgroundColor: deliveryMode === 'STREAM' ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                  }}
                >
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="STREAM"
                    checked={deliveryMode === 'STREAM'}
                    onChange={() => setDeliveryMode('STREAM')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Live Stream</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>YouTube / Vimeo broadcast</div>
                  </div>
                </label>
              </div>
            </div>

            {deliveryMode === 'TEAMS' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                  Microsoft Teams Meeting URL *
                </label>
                <input
                  name="teamsJoinUrl"
                  placeholder="https://teams.microsoft.com/l/meetup-join/..."
                  required
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
                />
              </div>
            )}

            {deliveryMode === 'STREAM' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                  Live Stream / Broadcast URL *
                </label>
                <input
                  name="liveStreamUrl"
                  placeholder="https://www.youtube.com/watch?v=... or Vimeo URL"
                  required
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
                />
              </div>
            )}

            {/* Visibility Mode */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                Audience Access &amp; Visibility
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                <label
                  style={{
                    padding: '1rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${selectedVisibility === 'PUBLIC' ? '#059669' : '#cbd5e1'}`,
                    backgroundColor: selectedVisibility === 'PUBLIC' ? '#ecfdf5' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                  }}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value="PUBLIC"
                    checked={selectedVisibility === 'PUBLIC'}
                    onChange={() => setSelectedVisibility('PUBLIC')}
                    style={{ marginTop: '0.2rem' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#065f46' }}>Public (All Course Trainees)</div>
                    <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: '0.2rem', lineHeight: 1.4 }}>
                      Open to all officers. Appears directly on their Live schedule with immediate access.
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    padding: '1rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${selectedVisibility === 'PRIVATE' ? '#dc2626' : '#cbd5e1'}`,
                    backgroundColor: selectedVisibility === 'PRIVATE' ? '#fef2f2' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                  }}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value="PRIVATE"
                    checked={selectedVisibility === 'PRIVATE'}
                    onChange={() => setSelectedVisibility('PRIVATE')}
                    style={{ marginTop: '0.2rem' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#991b1b' }}>Private (Passcode / Request Access)</div>
                    <div style={{ fontSize: '0.78rem', color: '#b91c1c', marginTop: '0.2rem', lineHeight: 1.4 }}>
                      Appears in Live schedule with Private badge. Trainees must enter an invite code or click &quot;Request Access&quot; to join.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Targeted Staff Invites for Private Sessions */}
            {selectedVisibility === 'PRIVATE' && (
              <div style={{ gridColumn: '1 / -1', background: '#f8fafc', padding: '1.25rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                {allStaff.length > 0 && (
                  <>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                      Pre-approve Targeted Staff from Roster
                    </label>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 0.5rem 0' }}>
                      Select staff members who will receive private invitations:
                    </p>
                    <div style={{ maxHeight: '130px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.5rem', background: '#fff', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.35rem' }}>
                      {allStaff.map((staff) => (
                        <label key={staff.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#334155', cursor: 'pointer' }}>
                          <input type="checkbox" name="invitedUserIds" value={staff.id} />
                          <span>{staff.name} {staff.department ? `(${staff.department})` : ''}</span>
                        </label>
                      ))}
                    </div>
                  </>
                )}

                <div style={{ marginTop: allStaff.length > 0 ? '1rem' : '0', paddingTop: allStaff.length > 0 ? '0.85rem' : '0', borderTop: allStaff.length > 0 ? '1px solid #e2e8f0' : 'none' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                    Invite Staff by Email Address (Including People Yet to Log In)
                  </label>
                  <textarea
                    name="manualInviteEmails"
                    rows={2}
                    placeholder="Enter email addresses separated by commas or newlines, e.g.:&#10;new.officer@nafdac.gov.ng, inspector.bello@nafdac.gov.ng"
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <div style={{ marginTop: '0.35rem', padding: '0.5rem 0.75rem', backgroundColor: '#eff6ff', borderRadius: '6px', border: '1px solid #bfdbfe', fontSize: '0.78rem', color: '#1e40af', lineHeight: 1.4 }}>
                    <strong>Automated Notification Dispatch:</strong> Active officers receive a direct session invite pass with classroom link. Staff who have <em>not logged in yet</em> automatically receive an onboarding email with step-by-step account activation and their private passcode.
                  </div>
                </div>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Attendance Code (For ISO Signing)
              </label>
              <input
                name="attendanceCode"
                placeholder="Leave blank to auto-generate"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', textTransform: 'uppercase' }}
              />
              <small style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                Shared verbally during class to verify trainee presence
              </small>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Max Capacity Seats (Optional)
              </label>
              <input
                name="maxParticipants"
                type="number"
                min="1"
                placeholder="e.g. 100"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Session Agenda &amp; Objectives
              </label>
              <textarea
                name="summary"
                rows={3}
                placeholder="Outline discussion points, required pre-readings, and workshop goals..."
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="submit"
                style={{
                  backgroundColor: '#0f5132',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  padding: '0.85rem 1.75rem',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                Schedule &amp; Publish Session
              </button>
              <button
                type="button"
                onClick={() => setShowScheduleForm(false)}
                style={{
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  padding: '0.85rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── LIST OF SCHEDULED SESSIONS FOR THIS COURSE ── */}
      <div style={{ marginTop: '1.5rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
          Configured Live Sessions ({safeSessions.length})
        </h3>

        {safeSessions.length === 0 ? (
          <div style={{
            padding: '2.5rem 2rem',
            background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
            borderRadius: '14px',
            border: '1.5px dashed #059669',
            textAlign: 'center',
            boxShadow: '0 4px 14px rgba(5,150,105,0.06)'
          }}>
            
            <div style={{ fontWeight: 800, color: '#064e3b', fontSize: '1.15rem' }}>
              Live Masterclass &amp; Virtual Classroom Setup
            </div>
            <p style={{ color: '#047857', fontSize: '0.92rem', maxWidth: '520px', margin: '0.4rem auto 1.5rem', lineHeight: 1.5 }}>
              This course is configured for Live Interactive Training. Schedule your live virtual classroom session below to generate the encrypted meeting room, attendance code, and trainee calendar invitations.
            </p>
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowScheduleForm(true)}
                style={{
                  backgroundColor: '#0f5132',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.75rem 1.75rem',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(15,81,50,0.25)',
                }}
              >
                + Schedule Live Virtual Classroom Now
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {safeSessions.map((session) => {
              const startDate = new Date(session.startsAt)
              const isValidDate = !isNaN(startDate.getTime())
              const dateStr = isValidDate
                ? startDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' })
                : 'Date TBA'
              const timeStr = isValidDate
                ? startDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })
                : ''
              const isPrivate = session.visibility === 'PRIVATE'
              const isCompleted = session.status === 'COMPLETED'

              return (
                <div
                  key={session.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '1.25rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                    position: 'relative',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          backgroundColor: isCompleted ? '#f1f5f9' : '#0f5132',
                          color: isCompleted ? '#475569' : '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '4px',
                        }}
                      >
                        {isCompleted ? 'COMPLETED' : 'SCHEDULED'}
                      </span>
                      {isPrivate ? (
                        <span style={{ backgroundColor: '#fef2f2', color: '#991b1b', fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                          PRIVATE
                        </span>
                      ) : (
                        <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                          PUBLIC
                        </span>
                      )}
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                        {dateStr} at {timeStr}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {!isCompleted && canEdit && (
                        <button
                          type="button"
                          disabled={isPending && startingSessionId === session.id}
                          onClick={() => handleStartMeeting(session.id)}
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            color: '#ffffff',
                            backgroundColor: '#dc2626',
                            padding: '0.4rem 0.9rem',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: isPending && startingSessionId === session.id ? 'not-allowed' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            boxShadow: '0 2px 6px rgba(220,38,38,0.25)',
                          }}
                        >
                          {startingSessionId === session.id ? 'Starting Session...' : 'Start Meeting as Host'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setPreviewSessionId(previewSessionId === session.id ? null : session.id)}
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#0f5132',
                          backgroundColor: previewSessionId === session.id ? '#dcfce7' : '#ecfdf5',
                          border: '1px solid #a7f3d0',
                          padding: '0.4rem 0.85rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        {previewSessionId === session.id ? 'Close In-Page Preview' : 'Preview Embedded Classroom'}
                      </button>

                      <Link
                        href={`/dashboard/live/${session.id}`}
                        target="_blank"
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#334155',
                          textDecoration: 'none',
                          backgroundColor: '#f1f5f9',
                          padding: '0.4rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                        }}
                      >
                        Open Classroom ↗
                      </Link>
                    </div>
                  </div>

                  <h4 style={{ margin: '0.6rem 0 0.3rem 0', fontSize: '1.05rem', color: '#0f172a' }}>
                    {session.title}
                  </h4>
                  {session.summary && (
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.85rem', color: '#64748b', lineHeight: 1.5 }}>
                      {session.summary}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', fontSize: '0.82rem', color: '#475569', background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <div>
                      Trainer: <strong>{session.organizerName || 'QMS Lead'}</strong>
                    </div>

                    {session.attendanceCode && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span>Attendance PIN:</span>
                        <code style={{ color: '#0f5132', fontWeight: 800, background: '#ecfdf5', padding: '2px 6px', borderRadius: '4px' }}>
                          {session.attendanceCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(session.attendanceCode!, session.id)}
                          style={{
                            background: copiedCodeId === session.id ? '#059669' : '#ffffff',
                            color: copiedCodeId === session.id ? '#ffffff' : '#334155',
                            border: '1px solid #cbd5e1',
                            borderRadius: '4px',
                            padding: '2px 6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {copiedCodeId === session.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}

                    {session.inviteCode && (
                      <div>
                        Invite Code: <code style={{ color: '#dc2626', fontWeight: 800 }}>{session.inviteCode}</code>
                      </div>
                    )}

                    <div>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(session.id)}
                        style={{
                          background: copiedLinkId === session.id ? '#059669' : '#ffffff',
                          color: copiedLinkId === session.id ? '#ffffff' : '#0284c7',
                          border: '1px solid #bae6fd',
                          borderRadius: '4px',
                          padding: '2px 8px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedLinkId === session.id ? 'Trainee Link Copied' : 'Copy Trainee Link'}
                      </button>
                    </div>

                    {session.recordingUrl && (
                      <div>
                        Recording: <span style={{ color: '#059669', fontWeight: 700 }}>Attached</span>
                      </div>
                    )}
                  </div>

                  {/* ── IN-STUDIO EMBEDDED CLASSROOM PREVIEW ── */}
                  {previewSessionId === session.id && (
                    <div style={{ marginTop: '1rem', borderRadius: '12px', overflow: 'hidden', border: '2px solid #0f5132', background: '#0f172a' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0f5132', color: '#fff', padding: '0.55rem 1rem', fontSize: '0.85rem', fontWeight: 700 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          In-Studio Classroom Preview (Organizer View)
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewSessionId(null)}
                          style={{ background: 'none', border: 'none', color: '#fff', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 700 }}
                        >
                          Close Preview
                        </button>
                      </div>
                      <div style={{ width: '100%', aspectRatio: '16 / 9' }}>
                        <iframe
                          src={session.joinUrl || session.teamsJoinUrl || `https://meet.jit.si/NAFDAC-QMS-Preview-${session.id}`}
                          title="NAFDAC Live Classroom In-Studio Preview"
                          allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
                          style={{ width: '100%', height: '100%', border: 'none' }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Recording Embed / Replay Form */}
                  {canEdit && (
                    <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
                      {editingRecordingId === session.id ? (
                        <form
                          action={async (formData: FormData) => {
                            await attachSessionRecordingAction(session.id, formData)
                            setEditingRecordingId(null)
                          }}
                          style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}
                        >
                          <input
                            name="recordingUrl"
                            defaultValue={session.recordingUrl || ''}
                            placeholder="Replay URL (e.g. YouTube, Vimeo, or MP4 link)"
                            style={{ flex: 1, minWidth: '240px', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                          />
                          <select
                            name="status"
                            defaultValue={session.status}
                            style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                          >
                            <option value="SCHEDULED">Status: SCHEDULED</option>
                            <option value="COMPLETED">Status: COMPLETED</option>
                          </select>
                          <button
                            type="submit"
                            style={{
                              backgroundColor: '#0f5132',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '6px',
                              padding: '0.5rem 0.9rem',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            Save Replay
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRecordingId(null)}
                            style={{
                              backgroundColor: '#f1f5f9',
                              color: '#64748b',
                              border: '1px solid #cbd5e1',
                              borderRadius: '6px',
                              padding: '0.5rem 0.75rem',
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {session.recordingUrl ? 'Replay is active for trainees' : 'No post-session recording attached'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingRecordingId(session.id)}
                            style={{
                              backgroundColor: 'transparent',
                              border: 'none',
                              color: '#0f5132',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              textDecoration: 'underline',
                            }}
                          >
                            {session.recordingUrl ? 'Edit Recording Link' : '+ Attach Replay Recording'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
