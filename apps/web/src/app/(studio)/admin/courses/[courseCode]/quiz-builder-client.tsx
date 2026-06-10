'use client'

import { useState } from 'react'

type Props = {
  courseId: string
  stage: 'PRE_TEST' | 'POST_TEST'
  existingTitle?: string
  existingQuestionCount?: number
  createAction: (courseId: string, stage: 'PRE_TEST' | 'POST_TEST', formData: FormData) => Promise<void>
}

type QuestionDraft = {
  questionText: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string
  correctAnswer: string
}

const emptyQuestion: QuestionDraft = {
  questionText: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctAnswer: '',
}

export function QuizBuilderClient({ courseId, stage, existingTitle, existingQuestionCount, createAction }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [questions, setQuestions] = useState<QuestionDraft[]>([{ ...emptyQuestion }])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const label = stage === 'PRE_TEST' ? 'Pre-Test' : 'Post-Test'
  const hasExisting = !!existingTitle

  function addQuestion() {
    setQuestions(prev => [...prev, { ...emptyQuestion }])
  }

  function removeQuestion(index: number) {
    if (questions.length <= 1) return
    setQuestions(prev => prev.filter((_, i) => i !== index))
  }

  function updateQuestion(index: number, field: keyof QuestionDraft, value: string) {
    setQuestions(prev => prev.map((q, i) => i === index ? { ...q, [field]: value } : q))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)
    const formData = new FormData(e.currentTarget)
    await createAction(courseId, stage, formData)
    setIsSubmitting(false)
    setIsOpen(false)
  }

  return (
    <div className="quiz-builder-section">
      <div className="quiz-builder-header">
        <div className="quiz-builder-info">
          <div className={`quiz-stage-badge ${stage.toLowerCase()}`}>
            {stage === 'PRE_TEST' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"></path></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            )}
            <span>{label}</span>
          </div>
          {hasExisting ? (
            <p className="quiz-existing-info">
              <strong>{existingTitle}</strong> — {existingQuestionCount} question{existingQuestionCount !== 1 ? 's' : ''}
            </p>
          ) : (
            <p className="quiz-empty-info">No {label.toLowerCase()} configured yet</p>
          )}
        </div>
        <button 
          type="button" 
          className={hasExisting ? 'premium-btn-secondary' : 'premium-btn-primary'}
          onClick={() => setIsOpen(!isOpen)}
        >
          {hasExisting ? `Edit ${label}` : `Create ${label}`}
        </button>
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="quiz-builder-form">
          <div className="form-grid-2">
            <div className="premium-input-wrap">
              <label>{label} Title</label>
              <input name="title" required defaultValue={existingTitle || `${label} Assessment`} placeholder={`${label} Assessment`} />
            </div>
            <div className="premium-input-wrap">
              <label>Pass Score (%)</label>
              <input name="passScore" type="number" min="0" max="100" defaultValue={stage === 'POST_TEST' ? 70 : 0} />
              {stage === 'PRE_TEST' && <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>Pre-test only requires completion, not passing</small>}
            </div>
          </div>

          <div className="form-grid-2" style={{ marginTop: '1rem' }}>
            <div className="premium-input-wrap">
              <label>Max Attempts</label>
              <input name="maxAttempts" type="number" min="1" placeholder="Unlimited" />
            </div>
            <div className="premium-input-wrap">
              <label>Instructions (optional)</label>
              <input name="instructions" placeholder="Read each question carefully..." />
            </div>
          </div>

          <div className="quiz-questions-list">
            <h4>Questions</h4>
            {questions.map((q, i) => (
              <div key={i} className="quiz-question-card">
                <div className="quiz-question-header">
                  <span className="question-number">Q{i + 1}</span>
                  {questions.length > 1 && (
                    <button type="button" className="quiz-remove-btn" onClick={() => removeQuestion(i)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                  )}
                </div>

                <div className="premium-input-wrap">
                  <label>Question</label>
                  <textarea
                    name={`questionText_${i}`}
                    required
                    rows={2}
                    value={q.questionText}
                    onChange={e => updateQuestion(i, 'questionText', e.target.value)}
                    placeholder="What is the primary purpose of...?"
                  />
                </div>

                <div className="form-grid-2" style={{ marginTop: '0.75rem' }}>
                  <div className="premium-input-wrap">
                    <label>Option A</label>
                    <input name={`optionA_${i}`} required value={q.optionA} onChange={e => updateQuestion(i, 'optionA', e.target.value)} placeholder="First option" />
                  </div>
                  <div className="premium-input-wrap">
                    <label>Option B</label>
                    <input name={`optionB_${i}`} required value={q.optionB} onChange={e => updateQuestion(i, 'optionB', e.target.value)} placeholder="Second option" />
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: '0.75rem' }}>
                  <div className="premium-input-wrap">
                    <label>Option C (optional)</label>
                    <input name={`optionC_${i}`} value={q.optionC} onChange={e => updateQuestion(i, 'optionC', e.target.value)} placeholder="Third option" />
                  </div>
                  <div className="premium-input-wrap">
                    <label>Option D (optional)</label>
                    <input name={`optionD_${i}`} value={q.optionD} onChange={e => updateQuestion(i, 'optionD', e.target.value)} placeholder="Fourth option" />
                  </div>
                </div>

                <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                  <label>Correct Answer</label>
                  <select
                    name={`correctAnswer_${i}`}
                    required
                    value={q.correctAnswer}
                    onChange={e => updateQuestion(i, 'correctAnswer', e.target.value)}
                  >
                    <option value="">Select correct answer...</option>
                    {q.optionA && <option value={q.optionA}>{q.optionA}</option>}
                    {q.optionB && <option value={q.optionB}>{q.optionB}</option>}
                    {q.optionC && <option value={q.optionC}>{q.optionC}</option>}
                    {q.optionD && <option value={q.optionD}>{q.optionD}</option>}
                  </select>
                </div>
              </div>
            ))}

            <button type="button" className="premium-btn-secondary" onClick={addQuestion} style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
              + Add Another Question
            </button>
          </div>

          <div className="quiz-builder-actions">
            <button type="button" className="premium-btn-secondary" onClick={() => setIsOpen(false)}>Cancel</button>
            <button type="submit" className="premium-btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : `Save ${label}`}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
