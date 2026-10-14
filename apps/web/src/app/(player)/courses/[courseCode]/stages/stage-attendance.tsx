'use client'

import React from 'react'
import Link from 'next/link'
import type { TrainingSessionDetail } from '@/modules/live-training/types'

type StageAttendanceProps = {
  courseId: string
  canAccessAttendance: boolean
  isPreviewMode?: boolean
  attendanceVerified: boolean
  activeLiveSession: TrainingSessionDetail | null
  currentUser?: {
    id: string
    name: string
    role: string
    department?: string | null
  }
  attendanceCodeInput: string
  setAttendanceCodeInput: (code: string) => void
  attendanceActionMsg: { type: 'success' | 'error'; text: string } | null
  evaluationActionMsg: { type: 'success' | 'error'; text: string } | null
  isPending: boolean
  handleVerifyAttendance: (e: React.FormEvent) => void
  handleTrainerEvaluation: (e: React.FormEvent<HTMLFormElement>) => void
  onNavigateToPostTest: () => void
}

export function StageAttendance({
  canAccessAttendance,
  isPreviewMode,
  attendanceVerified,
  attendanceCodeInput,
  setAttendanceCodeInput,
  attendanceActionMsg,
  evaluationActionMsg,
  isPending,
  handleVerifyAttendance,
  handleTrainerEvaluation,
  onNavigateToPostTest,
}: StageAttendanceProps) {
  return (
    <div
      style={{
        maxWidth: '680px',
        margin: '2rem auto',
        padding: '2.5rem',
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
      }}
    >
      {!canAccessAttendance && !isPreviewMode ? (
        <div style={{ textAlign: 'center' }}>
          <span
            style={{
              backgroundColor: '#fef3c7',
              color: '#92400e',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              textTransform: 'uppercase',
            }}
          >
            Post-Test Incomplete
          </span>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
            Complete Post-Test to Unlock Attendance
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            Official ISO 9001 compliance mandates taking the 5-minute post-test before attendance verification is unlocked.
          </p>
          <button
            type="button"
            onClick={onNavigateToPostTest}
            style={{
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.92rem',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Take 5-Minute Post-Test →
          </button>
        </div>
      ) : (
        <div>
          <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
            <span
              style={{
                display: 'inline-block',
                padding: '0.3rem 0.85rem',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                backgroundColor: attendanceVerified ? '#ecfdf5' : '#e0e7ff',
                color: attendanceVerified ? '#065f46' : '#3730a3',
                border: `1px solid ${attendanceVerified ? '#a7f3d0' : '#c7d2fe'}`,
                marginBottom: '0.75rem',
              }}
            >
              {attendanceVerified ? 'Attendance Verified' : 'Stage 4: Final Verification'}
            </span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
              ISO 9001 Attendance &amp; Certification
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.92rem', maxWidth: '520px', margin: '0 auto', lineHeight: 1.5 }}>
              Enter the official 6-digit attendance code announced by the trainer during the live training session.
            </p>
          </div>

          {attendanceActionMsg && (
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                marginBottom: '1.5rem',
                fontSize: '0.88rem',
                fontWeight: 600,
                backgroundColor: attendanceActionMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                color: attendanceActionMsg.type === 'success' ? '#065f46' : '#991b1b',
                border: `1px solid ${attendanceActionMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                textAlign: 'center',
              }}
            >
              {attendanceActionMsg.text}
            </div>
          )}

          {attendanceVerified ? (
            <div
              style={{
                backgroundColor: '#f0fdf4',
                border: '1.5px solid #a7f3d0',
                borderRadius: '12px',
                padding: '1.75rem',
                textAlign: 'center',
                marginBottom: '2rem',
              }}
            >
              <div style={{ color: '#064e3b', fontWeight: 900, fontSize: '1.25rem', marginBottom: '0.35rem' }}>
                Official Attendance Confirmed
              </div>
              <p style={{ color: '#047857', fontSize: '0.88rem', margin: '0 0 1.25rem', lineHeight: 1.5 }}>
                Your attendance has been verified, recorded, and logged under ISO 9001 compliance standards. You have satisfied all masterclass requirements.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Link
                  href="/dashboard/certificates"
                  style={{
                    backgroundColor: '#0f5132',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
                  }}
                >
                  View Training Certificates →
                </Link>
                <Link
                  href="/dashboard"
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    padding: '0.75rem 1.25rem',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  Return to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleVerifyAttendance} style={{ maxWidth: '420px', margin: '0 auto 2rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#475569',
                    marginBottom: '0.4rem',
                    textAlign: 'center',
                  }}
                >
                  6-Digit Attendance Code
                </label>
                <input
                  type="text"
                  value={attendanceCodeInput}
                  onChange={(e) => setAttendanceCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. QMS-2026 or PIN"
                  required
                  maxLength={16}
                  style={{
                    width: '100%',
                    padding: '0.85rem',
                    fontSize: '1.25rem',
                    fontWeight: 900,
                    textAlign: 'center',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    borderRadius: '8px',
                    border: '2px solid #0f5132',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                style={{
                  width: '100%',
                  padding: '0.85rem',
                  backgroundColor: '#0f5132',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: isPending ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
                }}
              >
                {isPending ? 'Verifying Code...' : 'Submit Attendance Verification'}
              </button>
            </form>
          )}

          {/* Post-Session Trainer Feedback Form */}
          <div
            style={{
              marginTop: '2rem',
              paddingTop: '1.75rem',
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem' }}>
              Trainer Evaluation &amp; Feedback
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0 0 1rem', lineHeight: 1.5 }}>
              Provide confidential feedback on session quality and practical relevance to support ongoing curriculum improvements.
            </p>

            {evaluationActionMsg && (
              <div
                style={{
                  padding: '0.65rem 1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  backgroundColor: evaluationActionMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  color: evaluationActionMsg.type === 'success' ? '#065f46' : '#991b1b',
                }}
              >
                {evaluationActionMsg.text}
              </div>
            )}

            <form onSubmit={handleTrainerEvaluation} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                    Content Quality (1 to 5)
                  </label>
                  <select
                    name="contentRating"
                    defaultValue="5"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#ffffff' }}
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Good</option>
                    <option value="3">3 - Satisfactory</option>
                    <option value="2">2 - Fair</option>
                    <option value="1">1 - Unsatisfactory</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                    Trainer Delivery (1 to 5)
                  </label>
                  <select
                    name="trainerRating"
                    defaultValue="5"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#ffffff' }}
                  >
                    <option value="5">5 - Highly Engaging</option>
                    <option value="4">4 - Good</option>
                    <option value="3">3 - Satisfactory</option>
                    <option value="2">2 - Needs Improvement</option>
                    <option value="1">1 - Ineffective</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                    Job Relevance (1 to 5)
                  </label>
                  <select
                    name="usefulnessRating"
                    defaultValue="5"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#ffffff' }}
                  >
                    <option value="5">5 - Highly Applicable</option>
                    <option value="4">4 - Helpful</option>
                    <option value="3">3 - Somewhat Useful</option>
                    <option value="2">2 - Limited Relevance</option>
                    <option value="1">1 - Not Applicable</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                  Optional Feedback / Notes
                </label>
                <textarea
                  name="comments"
                  rows={2}
                  placeholder="Share suggestions or specific topics you would like covered in follow-up sessions..."
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                style={{
                  alignSelf: 'flex-start',
                  padding: '0.65rem 1.25rem',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Submit Session Feedback
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
