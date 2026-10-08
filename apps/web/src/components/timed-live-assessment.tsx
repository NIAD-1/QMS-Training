'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { PrePostTestView, AssessmentQuestion } from '@/modules/courses/types'
import { submitAssessmentAction } from '@/modules/learning/actions'

type Props = {
  courseId: string
  assessment: PrePostTestView
  stageType: 'PRE_TEST' | 'POST_TEST'
  timeLimitSeconds?: number // Default: 300 seconds (5 minutes)
  onComplete: (score: number, passed: boolean) => void
  onCancel?: () => void
  onProceedNext?: () => void
  isAlreadyCompleted?: boolean
}

export function TimedLiveAssessment({
  courseId,
  assessment,
  stageType,
  timeLimitSeconds = 300,
  onComplete,
  onCancel,
  onProceedNext,
  isAlreadyCompleted = false,
}: Props) {
  const isPreTest = stageType === 'PRE_TEST'
  const questions: AssessmentQuestion[] = Array.isArray(assessment.questions) ? assessment.questions : []
  const storageTimerKey = `nafdac_timed_assessment_${assessment.id}_start`

  // State
  const [hasStarted, setHasStarted] = useState<boolean>(() => {
    if (isAlreadyCompleted) return true
    if (typeof window !== 'undefined') {
      const savedStart = sessionStorage.getItem(storageTimerKey)
      return Boolean(savedStart)
    }
    return false
  })

  const [timeLeft, setTimeLeft] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const savedStart = sessionStorage.getItem(storageTimerKey)
      if (savedStart) {
        const elapsed = Math.floor((Date.now() - parseInt(savedStart, 10)) / 1000)
        return Math.max(0, timeLimitSeconds - elapsed)
      }
    }
    return timeLimitSeconds
  })

  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [submissionResult, setSubmissionResult] = useState<{
    score: number
    passed: boolean
    autoSubmitted: boolean
    message?: string
  } | null>(() => {
    if (isAlreadyCompleted) {
      return {
        score: assessment.bestScore ?? 100,
        passed: assessment.isPassed,
        autoSubmitted: false,
      }
    }
    return null
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Keep a ref to the latest answers so autoSubmit has access to current state
  const answersRef = useRef(answers)
  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  // Central submission logic
  const executeSubmission = useCallback(
    async (isAuto = false) => {
      if (isSubmitting) return
      setIsSubmitting(true)
      setErrorMessage(null)

      try {
        const currentAnswers = answersRef.current
        const res = await submitAssessmentAction(courseId, assessment.id, currentAnswers)

        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(storageTimerKey)
        }

        if (res.success) {
          const score = res.score ?? 0
          const passed = isPreTest ? true : Boolean(res.passed)
          setSubmissionResult({
            score,
            passed,
            autoSubmitted: isAuto,
          })
          onComplete(score, passed)
        } else {
          setErrorMessage(res.error || 'Failed to submit assessment. Please retry.')
          setIsSubmitting(false)
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Network error submitting assessment'
        setErrorMessage(msg)
        setIsSubmitting(false)
      }
    },
    [courseId, assessment.id, isPreTest, isSubmitting, onComplete, storageTimerKey]
  )

  // Start test
  const handleStart = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(storageTimerKey, Date.now().toString())
    }
    setTimeLeft(timeLimitSeconds)
    setHasStarted(true)
  }

  // Timer countdown loop
  useEffect(() => {
    if (!hasStarted || submissionResult || isSubmitting) return

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          // Time expired: auto-submit immediately
          executeSubmission(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [hasStarted, submissionResult, isSubmitting, executeSubmission])

  // Formatting helpers
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const progressPercent = Math.max(0, Math.min(100, (timeLeft / timeLimitSeconds) * 100))
  const isWarningTime = timeLeft <= 60

  const answeredCount = Object.keys(answers).filter((k) => (answers[k] || '').trim().length > 0).length

  // ── VIEW 1: ALREADY COMPLETED OR SUBMITTED RESULT ──
  if (submissionResult) {
    const isPassing = isPreTest || submissionResult.passed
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
          textAlign: 'center',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '0.35rem 0.95rem',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            backgroundColor: isPassing ? '#ecfdf5' : '#fef2f2',
            color: isPassing ? '#065f46' : '#991b1b',
            border: `1px solid ${isPassing ? '#a7f3d0' : '#fecaca'}`,
            marginBottom: '1rem',
          }}
        >
          {isPreTest ? 'Pre-Test Diagnostic Completed' : isPassing ? 'Post-Test Passed' : 'Post-Test Recorded'}
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
          {isPreTest ? 'Baseline Pre-Test Evaluation' : 'Final Post-Test Assessment'}
        </h2>

        {submissionResult.autoSubmitted && (
          <div
            style={{
              padding: '0.65rem 1rem',
              borderRadius: '8px',
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              color: '#92400e',
              fontSize: '0.85rem',
              fontWeight: 600,
              maxWidth: '480px',
              margin: '0 auto 1.25rem',
            }}
          >
            5-minute timer elapsed (00:00). Your answers were automatically submitted.
          </div>
        )}

        <div
          style={{
            margin: '1.5rem auto',
            padding: '1.5rem',
            maxWidth: '320px',
            backgroundColor: '#f8fafc',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Your Score
          </div>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, color: isPassing ? '#0f5132' : '#dc2626', margin: '0.25rem 0' }}>
            {submissionResult.score}%
          </div>
          <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
            {isPreTest
              ? 'Diagnostic baseline benchmark logged'
              : `Required pass mark: ${assessment.passScore || 70}%`}
          </div>
        </div>

        <p style={{ color: '#475569', fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '520px', margin: '0 auto 2rem' }}>
          {isPreTest
            ? 'Your baseline competency responses have been securely timestamped and recorded. You may now enter the live virtual masterclass.'
            : isPassing
            ? 'Congratulations! You have satisfied the mastery criteria. Please proceed to verify your attendance code to record ISO compliance.'
            : 'Your post-test attempt has been recorded. Please verify your attendance code to conclude the session.'}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {onProceedNext && (
            <button
              type="button"
              onClick={onProceedNext}
              style={{
                backgroundColor: '#0f5132',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.92rem',
                padding: '0.75rem 1.75rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
              }}
            >
              {isPreTest ? 'Enter Virtual Classroom →' : 'Proceed to Attendance Verification →'}
            </button>
          )}

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              style={{
                backgroundColor: '#f1f5f9',
                color: '#334155',
                fontWeight: 700,
                fontSize: '0.88rem',
                padding: '0.75rem 1.25rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                cursor: 'pointer',
              }}
            >
              Return to Overview
            </button>
          )}
        </div>
      </div>
    )
  }

  // ── VIEW 2: WELCOME / INSTRUCTIONS BEFORE TIMER STARTS ──
  if (!hasStarted) {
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
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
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
              backgroundColor: '#ecfdf5',
              color: '#064e3b',
              border: '1px solid #a7f3d0',
              marginBottom: '0.75rem',
            }}
          >
            {isPreTest ? 'Stage 1: Pre-Training Evaluation' : 'Stage 3: Post-Training Evaluation'}
          </span>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
            {assessment.title || (isPreTest ? 'Baseline Pre-Test Assessment' : 'Final Post-Test Assessment')}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.92rem', maxWidth: '520px', margin: '0 auto', lineHeight: 1.5 }}>
            {assessment.instructions ||
              (isPreTest
                ? 'Complete this diagnostic test before joining the live training. Responses help evaluate baseline understanding.'
                : 'Complete this final evaluation following the live training to demonstrate subject mastery.')}
          </p>
        </div>

        {/* Timed Assessment Notice Box */}
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '1.25rem',
            marginBottom: '1.75rem',
          }}
        >
          <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem', marginBottom: '0.75rem' }}>
            Assessment Rules &amp; Time Limit:
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#475569', fontSize: '0.88rem', lineHeight: 1.6 }}>
            <li>
              <strong>5-Minute Strict Countdown:</strong> You will have exactly 5 minutes (300 seconds) to complete all questions.
            </li>
            <li>
              <strong>Automatic Submission:</strong> When the countdown reaches <strong>00:00</strong>, all marked answers will be automatically submitted without manual intervention.
            </li>
            <li>
              <strong>Questions:</strong> Total of <strong>{questions.length} question(s)</strong>.
            </li>
            {!isPreTest && (
              <li>
                <strong>Passing Threshold:</strong> Minimum pass score is <strong>{assessment.passScore || 70}%</strong>.
              </li>
            )}
          </ul>
        </div>

        {questions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b', fontSize: '0.9rem' }}>
            <p>No questions are currently configured for this assessment.</p>
            <button
              type="button"
              onClick={() => executeSubmission(false)}
              disabled={isSubmitting}
              style={{
                backgroundColor: '#0f5132',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                padding: '0.65rem 1.5rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              {isSubmitting ? 'Recording...' : 'Acknowledge & Continue'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleStart}
              style={{
                backgroundColor: '#0f5132',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.95rem',
                padding: '0.85rem 2rem',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
              }}
            >
              Start 5-Minute Assessment Now
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  padding: '0.85rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </div>
    )
  }

  // ── VIEW 3: IN-PROGRESS TEST WITH 5-MINUTE LIVE TIMER ──
  return (
    <div
      style={{
        maxWidth: '760px',
        margin: '1.5rem auto 3rem',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Sticky Countdown Header */}
      <div
        style={{
          position: 'sticky',
          top: '1rem',
          zIndex: 40,
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: `1.5px solid ${isWarningTime ? '#ef4444' : '#e2e8f0'}`,
          boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
          padding: '0.85rem 1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isPreTest ? 'Stage 1: Pre-Test' : 'Stage 3: Post-Test'}
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              {assessment.title || (isPreTest ? 'Pre-Test Diagnostic' : 'Mastery Post-Test')}
            </div>
          </div>

          {/* Time Display */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.72rem', color: isWarningTime ? '#dc2626' : '#64748b', fontWeight: 700 }}>
                {isWarningTime ? 'Time Expiring Soon' : 'Time Remaining'}
              </div>
              <div
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 900,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  color: isWarningTime ? '#dc2626' : '#0f5132',
                  lineHeight: 1.1,
                }}
              >
                {formattedTime}
              </div>
            </div>

            <button
              type="button"
              onClick={() => executeSubmission(false)}
              disabled={isSubmitting}
              style={{
                backgroundColor: '#0f5132',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.85rem',
                padding: '0.55rem 1rem',
                borderRadius: '6px',
                border: 'none',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Answers'}
            </button>
          </div>
        </div>

        {/* Depleting Progress Bar */}
        <div
          style={{
            marginTop: '0.75rem',
            width: '100%',
            height: '6px',
            backgroundColor: '#e2e8f0',
            borderRadius: '999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPercent}%`,
              height: '100%',
              backgroundColor: isWarningTime ? '#dc2626' : '#10b981',
              transition: 'width 1s linear, background-color 0.5s ease',
            }}
          />
        </div>
      </div>

      {errorMessage && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '0.88rem',
            fontWeight: 600,
            marginBottom: '1rem',
          }}
        >
          {errorMessage}
        </div>
      )}

      {/* Questions Stack */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          executeSubmission(false)
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
      >
        {questions.map((q, qIndex) => {
          const selectedAnswer = answers[q.id] || ''
          const options = Array.isArray(q.answerOptions) ? q.answerOptions : []

          return (
            <div
              key={q.id || qIndex}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '1.5rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: selectedAnswer ? '#0f5132' : '#64748b',
                  }}
                >
                  Question {qIndex + 1} of {questions.length}
                </span>
                {selectedAnswer ? (
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#065f46', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '4px' }}>
                    Answered
                  </span>
                ) : (
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}>
                    Pending
                  </span>
                )}
              </div>

              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                {q.questionText}
              </div>

              {/* Radio Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {options.map((optionText, optIndex) => {
                  const isChecked = selectedAnswer === optionText
                  const letter = String.fromCharCode(65 + optIndex)

                  return (
                    <label
                      key={optIndex}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.85rem',
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        border: `1.5px solid ${isChecked ? '#0f5132' : '#cbd5e1'}`,
                        backgroundColor: isChecked ? '#f0fdf4' : '#ffffff',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <input
                        type="radio"
                        name={`question_${q.id}`}
                        value={optionText}
                        checked={isChecked}
                        disabled={isSubmitting}
                        onChange={() => {
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: optionText,
                          }))
                        }}
                        style={{ display: 'none' }}
                      />
                      <span
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          backgroundColor: isChecked ? '#0f5132' : '#f1f5f9',
                          color: isChecked ? '#ffffff' : '#475569',
                          border: `1px solid ${isChecked ? '#0f5132' : '#cbd5e1'}`,
                          flexShrink: 0,
                        }}
                      >
                        {letter}
                      </span>
                      <span
                        style={{
                          fontSize: '0.92rem',
                          color: isChecked ? '#0f172a' : '#334155',
                          fontWeight: isChecked ? 600 : 400,
                          lineHeight: 1.45,
                        }}
                      >
                        {optionText}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* Footer Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.25rem 1.5rem',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ fontSize: '0.88rem', color: '#64748b' }}>
            Answered <strong style={{ color: '#0f172a' }}>{answeredCount}</strong> of <strong style={{ color: '#0f172a' }}>{questions.length}</strong> questions
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.95rem',
              padding: '0.75rem 1.75rem',
              borderRadius: '8px',
              border: 'none',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
            }}
          >
            {isSubmitting ? 'Submitting Answers...' : 'Submit Answers'}
          </button>
        </div>
      </form>
    </div>
  )
}
