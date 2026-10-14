'use client'

import React from 'react'
import type { PrePostTestView } from '@/modules/courses/types'
import { TimedLiveAssessment } from '@/components/timed-live-assessment'

type StagePreTestProps = {
  courseId: string
  preTest: PrePostTestView | null
  hasPreTestQuestions: boolean
  preTestCompleted: boolean
  onComplete: () => void
  onProceedNext: () => void
}

export function StagePreTest({
  courseId,
  preTest,
  hasPreTestQuestions,
  preTestCompleted,
  onComplete,
  onProceedNext,
}: StagePreTestProps) {
  return (
    <div>
      {preTest && hasPreTestQuestions ? (
        <TimedLiveAssessment
          courseId={courseId}
          assessment={preTest}
          stageType="PRE_TEST"
          timeLimitSeconds={300}
          isAlreadyCompleted={preTestCompleted}
          onComplete={onComplete}
          onProceedNext={onProceedNext}
        />
      ) : (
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
              backgroundColor: '#ecfdf5',
              color: '#065f46',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              textTransform: 'uppercase',
            }}
          >
            Stage 1 Not Required
          </span>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
            No Baseline Pre-Test Configured
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            The training instructor has not set a mandatory pre-test for this course. You can proceed directly to the virtual classroom.
          </p>
          <button
            type="button"
            onClick={onProceedNext}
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
            Enter Virtual Classroom →
          </button>
        </div>
      )}
    </div>
  )
}
