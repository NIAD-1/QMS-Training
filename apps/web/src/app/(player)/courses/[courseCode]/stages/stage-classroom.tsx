'use client'

import React from 'react'
import Link from 'next/link'
import type { TrainingSessionDetail } from '@/modules/live-training/types'
import { LiveClassroomView } from '@/components/live-classroom-view'

type StageClassroomProps = {
  courseCode: string
  courseTitle: string
  courseDescription: string
  canAccessLiveClassroom: boolean
  isPreviewMode?: boolean
  isHost?: boolean
  activeLiveSession: TrainingSessionDetail | null
  currentUser: {
    id: string
    name: string
    role: string
    department?: string | null
  }
  hasPostTestQuestions: boolean
  postTestCompleted: boolean
  onNavigateToPreTest: () => void
  onNavigateToPostTest: () => void
}

export function StageClassroom({
  courseCode,
  courseTitle,
  courseDescription,
  canAccessLiveClassroom,
  isPreviewMode,
  isHost,
  activeLiveSession,
  currentUser,
  hasPostTestQuestions,
  postTestCompleted,
  onNavigateToPreTest,
  onNavigateToPostTest,
}: StageClassroomProps) {
  if (!canAccessLiveClassroom && !isPreviewMode) {
    return (
      <div
        style={{
          maxWidth: '640px',
          margin: '3rem auto',
          padding: '2.5rem',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          textAlign: 'center',
        }}
      >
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
          Stage 1 Incomplete
        </span>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
          Please Complete Baseline Pre-Test First
        </h2>
        <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          Before accessing the virtual classroom, you must complete the 5-minute timed baseline pre-test. Responses will automatically submit at 00:00.
        </p>
        <button
          type="button"
          onClick={onNavigateToPreTest}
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
          Go to Stage 1: Pre-Test →
        </button>
      </div>
    )
  }

  if (activeLiveSession) {
    return (
      <div>
        {/* Live Session Status & Transition Ribbon */}
        <div
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                display: 'inline-block',
              }}
            />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
              Live Training in Progress
            </span>
            <span style={{ color: '#94a3b8' }}>•</span>
            <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
              Stage 1 Pre-Test complete. Once the trainer concludes, take the 5-minute Post-Test.
            </span>
          </div>

          <button
            type="button"
            onClick={onNavigateToPostTest}
            style={{
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.82rem',
              padding: '0.45rem 0.95rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 6px rgba(15,81,50,0.2)',
            }}
          >
            Conclude &amp; Proceed to Post-Test (5 min) →
          </button>
        </div>

        <LiveClassroomView
          session={activeLiveSession}
          currentUserId={currentUser.id}
          currentUserName={currentUser.name}
          currentUserRole={currentUser.role}
          currentUserDept={currentUser.department || null}
          postTestPending={Boolean(hasPostTestQuestions && !postTestCompleted)}
          onNavigateToPostTest={onNavigateToPostTest}
        />
      </div>
    )
  }

  return (
    <div
      style={{
        maxWidth: '720px',
        margin: '3rem auto',
        padding: '2.5rem',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 8px 30px rgba(0,0,0,0.04)',
        textAlign: 'center',
      }}
    >
      <span
        style={{
          backgroundColor: '#ecfdf5',
          color: '#0f5132',
          fontSize: '0.75rem',
          fontWeight: 800,
          padding: '0.25rem 0.75rem',
          borderRadius: '999px',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        Live Classroom Lobby
      </span>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
        {courseTitle}
      </h2>
      <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '520px', margin: '0 auto 2rem' }}>
        {courseDescription ||
          'This training is delivered as an interactive virtual masterclass. The facilitator is currently finalizing the session schedule.'}
      </p>

      {isHost ? (
        <div
          style={{
            backgroundColor: '#f0fdf4',
            border: '1.5px solid #a7f3d0',
            borderRadius: '12px',
            padding: '1.5rem',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ fontWeight: 800, color: '#064e3b', fontSize: '1rem', marginBottom: '0.35rem' }}>
            Notice: No Live Session Scheduled Yet
          </div>
          <p style={{ color: '#047857', fontSize: '0.85rem', margin: '0 0 1.25rem 0' }}>
            As a Course Organizer, visit the Course Studio to set the date, time, and meeting room platform for this webinar.
          </p>
          <Link
            href={`/admin/courses/${courseCode}`}
            style={{
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.9rem',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 2px 8px rgba(15,81,50,0.2)',
            }}
          >
            Schedule Live Session in Studio →
          </Link>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.5rem',
            color: '#475569',
            fontSize: '0.9rem',
          }}
        >
          The live session date will be announced shortly. You will receive an official notification and email invite once the classroom opens.
        </div>
      )}

      {/* Quick Link to Post-Test if available */}
      {hasPostTestQuestions && (
        <div style={{ marginTop: '1.5rem' }}>
          <button
            type="button"
            onClick={onNavigateToPostTest}
            style={{
              backgroundColor: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '0.65rem 1.25rem',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Preview Stage 3: Post-Test →
          </button>
        </div>
      )}
    </div>
  )
}
