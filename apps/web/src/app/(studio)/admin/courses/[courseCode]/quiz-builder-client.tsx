'use client'

import { useState } from 'react'

type Props = {
  courseId: string
  stage: 'PRE_TEST' | 'POST_TEST' | 'MODULE_QUIZ'
  moduleId?: string
  moduleTitle?: string
  existingTitle?: string
  existingQuestionCount?: number
  createAction: (courseId: string, stage: 'PRE_TEST' | 'POST_TEST' | 'MODULE_QUIZ', formData: FormData) => Promise<void>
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

export function QuizBuilderClient({ courseId, stage, moduleId, moduleTitle, existingTitle, existingQuestionCount, createAction }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [questions, setQuestions] = useState<QuestionDraft[]>([{ ...emptyQuestion }])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const label = stage === 'PRE_TEST' 
    ? 'Pre-Test' 
    : stage === 'POST_TEST' 
    ? 'Post-Test' 
    : moduleTitle 
    ? `Quiz: ${moduleTitle}` 
    : 'In-Training Module Quiz'

  const defaultTitle = existingTitle || (
    stage === 'PRE_TEST' 
      ? 'Pre-Test Diagnostic Assessment' 
      : stage === 'POST_TEST' 
      ? 'Final Mastery Post-Test' 
      : moduleTitle 
      ? `${moduleTitle} Quiz` 
      : 'Module Quiz'
  )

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
    // Clear error when user starts editing
    if (field === 'questionText') {
      setFormErrors(prev => ({ ...prev, [`question_${index}`]: '' }))
    }
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {}
    questions.forEach((q, i) => {
      if (!q.questionText.trim()) {
        errors[`question_${i}`] = 'Question text is required'
      }
      if (!q.correctAnswer) {
        errors[`answer_${i}`] = 'Please select a correct answer'
      }
      if (!q.optionA.trim() || !q.optionB.trim()) {
        errors[`options_${i}`] = 'At least two options are required'
      }
    })
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    
    if (!validateForm()) {
      const firstError = Object.values(formErrors)[0]
      if (firstError) {
        alert(firstError)
      }
      return
    }

    setIsSubmitting(true)
    try {
      const formData = new FormData(e.currentTarget)
      await createAction(courseId, stage, formData)
      setIsOpen(false)
      setQuestions([{ ...emptyQuestion }])
      setFormErrors({})
    } catch (err) {
      console.error('Failed to save quiz:', err)
      alert('Failed to save quiz. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="quiz-builder-section">
      <div className="quiz-builder-header">
        <div className="quiz-builder-info">
          <div className={`quiz-stage-badge ${stage.toLowerCase()}`}>
            {stage === 'PRE_TEST' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"></path></svg>
            ) : stage === 'POST_TEST' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
            )}
            <span>{stage === 'MODULE_QUIZ' && moduleTitle ? moduleTitle : label}</span>
          </div>
          {hasExisting ? (
            <p className="quiz-existing-info">
              <strong>{existingTitle}</strong> — {existingQuestionCount} question{existingQuestionCount !== 1 ? 's' : ''}
            </p>
          ) : (
            <p className="quiz-empty-info">No {stage === 'MODULE_QUIZ' ? 'quiz' : label.toLowerCase()} configured yet</p>
          )}
        </div>
        <button 
          type="button" 
          className={hasExisting ? 'premium-btn-secondary' : 'premium-btn-primary'}
          onClick={() => setIsOpen(!isOpen)}
        >
          {hasExisting ? `Edit ${stage === 'MODULE_QUIZ' ? 'Quiz' : label}` : `Create ${stage === 'MODULE_QUIZ' ? 'Quiz' : label}`}
        </button>
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="quiz-builder-form" noValidate>
          <input type="hidden" name="moduleId" value={moduleId || ''} />
          <div className="form-grid-2">
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-title-${stage}-${moduleId || 'global'}`}>Quiz Title *</label>
              <input 
                id={`quiz-title-${stage}-${moduleId || 'global'}`}
                name="title" 
                required 
                aria-required="true"
                defaultValue={defaultTitle} 
                placeholder="Assessment Title" 
              />
            </div>
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-pass-${stage}`}>Pass Score (%)</label>
              <input 
                id={`quiz-pass-${stage}`}
                name="passScore" 
                type="number" 
                min="0" 
                max="100" 
                defaultValue={stage === 'POST_TEST' ? 70 : 0} 
                aria-describedby="pass-score-help"
              />
              <p id="pass-score-help" style={{ color: '#64748b', marginTop: '0.25rem', fontSize: '0.75rem' }}>
                {stage === 'PRE_TEST' ? 'Pre-test only requires completion, not passing' : 'Learners must achieve this score to pass'}
              </p>
            </div>
          </div>

          <div className="form-grid-2" style={{ marginTop: '1rem' }}>
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-attempts-${stage}`}>Max Attempts</label>
              <input 
                id={`quiz-attempts-${stage}`}
                name="maxAttempts" 
                type="number" 
                min="1" 
                placeholder="Unlimited" 
                aria-describedby="attempts-help"
              />
              <p id="attempts-help" style={{ color: '#64748b', marginTop: '0.25rem', fontSize: '0.75rem' }}>Leave empty for unlimited attempts</p>
            </div>
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-instructions-${stage}`}>Instructions (optional)</label>
              <input 
                id={`quiz-instructions-${stage}`}
                name="instructions" 
                placeholder="Read each question carefully..." 
              />
            </div>
          </div>

          <div className="quiz-questions-list">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0 }}>Questions <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 400 }}>({questions.length})</span></h4>
              <button 
                type="button" 
                onClick={addQuestion}
                className="premium-btn-secondary"
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.3rem' }}>
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                Add Question
              </button>
            </div>
            {questions.map((q, i) => (
              <div key={i} className="quiz-question-card" style={{ 
                borderColor: formErrors[`question_${i}`] || formErrors[`answer_${i}`] || formErrors[`options_${i}`] ? '#ef4444' : undefined,
                backgroundColor: formErrors[`question_${i}`] || formErrors[`answer_${i}`] || formErrors[`options_${i}`] ? '#fef2f2' : undefined
              }}>
                <div className="quiz-question-header">
                  <span className="question-number">
                    <span style={{ fontSize: '0.7rem', color: '#64748b', marginRight: '0.25rem' }}>QUESTION</span>
                    {i + 1}
                  </span>
                  {questions.length > 1 && (
                    <button 
                      type="button" 
                      className="quiz-remove-btn" 
                      onClick={() => removeQuestion(i)}
                      aria-label={`Remove question ${i + 1}`}
                      title="Remove question"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                  )}
                </div>

                {formErrors[`question_${i}`] && (
                  <div role="alert" style={{ 
                    fontSize: '0.75rem', 
                    color: '#ef4444', 
                    marginBottom: '0.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <polyline points="12 16 12.01 16"></polyline>
                    </svg>
                    {formErrors[`question_${i}`]}
                  </div>
                )}

                <div className="premium-input-wrap">
                  <label htmlFor={`question-${i}`}>Question Text *</label>
                  <textarea
                    id={`question-${i}`}
                    name={`questionText_${i}`}
                    required
                    aria-required="true"
                    aria-invalid={!!formErrors[`question_${i}`]}
                    rows={2}
                    value={q.questionText}
                    onChange={e => updateQuestion(i, 'questionText', e.target.value)}
                    placeholder="What is the primary purpose of quality management in regulatory affairs?"
                    style={{
                      borderColor: formErrors[`question_${i}`] ? '#ef4444' : undefined,
                      backgroundColor: formErrors[`question_${i}`] ? '#fef2f2' : undefined
                    }}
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
