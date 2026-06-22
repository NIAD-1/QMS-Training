'use client'

import { useState, useTransition } from 'react'
import { submitAssessmentAction } from '@/modules/learning/actions'
import type { Assessment } from '@/modules/courses/types'

type Props = {
  courseId: string
  assessment: Assessment & { isPassed: boolean; bestScore: number | null }
}

export function CourseAssessmentClient({ courseId, assessment }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<{ passed: boolean; score: number } | null>(null)

  const handleOpen = () => {
    setIsOpen(true)
    setResult(null)
    setAnswers({})
  }

  const handleClose = () => {
    setIsOpen(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    startTransition(async () => {
      const res = await submitAssessmentAction(courseId, assessment.id, answers)
      if (res.success) {
        setResult({ passed: res.passed, score: res.score })
      }
    })
  }

  return (
    <div className="feature-panel" style={{ marginTop: '1rem', background: 'var(--brand-blue-50)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h4 style={{ color: 'var(--brand-blue-900)' }}>Quiz: {assessment.title}</h4>
          {assessment.isPassed ? (
            <p className="stage-meta" style={{ color: 'var(--brand-green-700)' }}>
              Passed with {assessment.bestScore}%
            </p>
          ) : (
            <p className="stage-meta">Required to pass: {assessment.passScore}%</p>
          )}
        </div>
        
        <button 
          onClick={handleOpen} 
          className={assessment.isPassed ? "button-secondary" : "button-primary"}
          style={{ minHeight: '2.4rem', padding: '0.4rem 1rem' }}
        >
          {assessment.isPassed ? 'Review Quiz' : 'Take Quiz'}
        </button>
      </div>

      {isOpen && (
        <div className="video-overlay" onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}>
          <div className="video-modal" style={{ maxWidth: '600px', backgroundColor: 'var(--surface-primary)' }}>
            <div className="video-modal-header">
              <div>
                <p className="eyebrow">Module Assessment</p>
                <h3>{assessment.title}</h3>
              </div>
              <button type="button" onClick={handleClose} className="button-secondary" style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem' }}>
                Close
              </button>
            </div>

            <div className="video-modal-footer" style={{ display: 'block', padding: '2rem' }}>
              {result ? (
                <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                  <h2 style={{ color: result.passed ? 'var(--brand-green-700)' : 'var(--tone-warning)' }}>
                    {result.passed ? 'Assessment Passed!' : 'Did not pass'}
                  </h2>
                  <p style={{ fontSize: '1.2rem', margin: '1rem 0' }}>Your score: <strong>{result.score}%</strong></p>
                  <p className="panel-copy">
                    {result.passed 
                      ? 'Congratulations! You have successfully completed this assessment.' 
                      : `You need a score of ${assessment.passScore}% to pass. Please review the material and try again.`}
                  </p>
                  <button onClick={handleClose} className="button-primary" style={{ marginTop: '2rem' }}>
                    Continue
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="form-stack">
                  {assessment.instructions && (
                    <p className="panel-copy" style={{ marginBottom: '1.5rem' }}>{assessment.instructions}</p>
                  )}

                  {assessment.questions.map((q, i) => (
                    <div key={q.id} style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid var(--border-neutral)', borderRadius: '8px' }}>
                      <p style={{ fontWeight: 600, marginBottom: '1rem' }}>{i + 1}. {q.questionText}</p>
                      <div className="field-stack">
                        {q.answerOptions.map((opt, j) => (
                          <label key={j} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem', background: 'var(--surface-secondary)', borderRadius: '4px' }}>
                            <input 
                              type="radio" 
                              name={q.id} 
                              value={opt}
                              checked={answers[q.id] === opt}
                              onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                              required
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button type="submit" className="button-primary" disabled={isPending}>
                      {isPending ? 'Submitting...' : 'Submit Answers'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
