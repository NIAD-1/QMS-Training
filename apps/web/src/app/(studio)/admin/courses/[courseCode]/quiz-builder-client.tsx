'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createPrePostTestAction } from '@/modules/admin/actions'

type Props = {
  courseId: string
  stage: 'PRE_TEST' | 'POST_TEST' | 'MODULE_QUIZ'
  moduleId?: string
  moduleTitle?: string
  existingTitle?: string
  existingPassScore?: number
  existingInstructions?: string | null
  existingMaxAttempts?: number | null
  existingQuestions?: Array<{
    questionText: string
    options: string[]
    correctAnswer: string
  }>
  existingQuestionCount?: number
  createAction?: (courseId: string, stage: 'PRE_TEST' | 'POST_TEST' | 'MODULE_QUIZ', formData: FormData) => Promise<void>
}

type QuestionDraft = {
  questionText: string
  options: string[]
  correctAnswer: string
}

const emptyQuestion: QuestionDraft = {
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: '',
}

export function QuizBuilderClient({ 
  courseId, 
  stage, 
  moduleId, 
  moduleTitle, 
  existingTitle, 
  existingPassScore,
  existingInstructions,
  existingMaxAttempts,
  existingQuestions,
  existingQuestionCount, 
  createAction 
}: Props) {
  const router = useRouter()

  function buildInitialQuestions(): QuestionDraft[] {
    if (existingQuestions && Array.isArray(existingQuestions) && existingQuestions.length > 0) {
      return existingQuestions.map((q) => {
        const rawOptions = Array.isArray(q?.options) ? q.options : []
        const options = [...rawOptions]
        while (options.length < 4) {
          options.push('')
        }
        return {
          questionText: q?.questionText || '',
          options,
          correctAnswer: q?.correctAnswer || options[0] || '',
        }
      })
    }
    return [{ questionText: '', options: ['', '', '', ''], correctAnswer: '' }]
  }

  const [isOpen, setIsOpen] = useState(false)
  const [questions, setQuestions] = useState<QuestionDraft[]>(buildInitialQuestions)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Smart Parser / Importer states
  const [importText, setImportText] = useState('')
  const [importFileName, setImportFileName] = useState('')
  const [isParsingDoc, setIsParsingDoc] = useState(false)
  const [parseStatusMsg, setParseStatusMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleToggleOpen = () => {
    if (!isOpen) {
      setQuestions(buildInitialQuestions())
      setFormErrors({})
      setParseStatusMsg(null)
    }
    setIsOpen(!isOpen)
  }

  // Restore draft questions if a platform deployment or page refresh happened
  useEffect(() => {
    try {
      const storageKey = `nafdac_draft_quiz_${courseId}_${stage}_${moduleId || 'main'}`
      const saved = sessionStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          setQuestions(parsed.questions)
          setIsOpen(true)
          setParseStatusMsg({
            type: 'success',
            text: `Restored ${parsed.questions.length} question${parsed.questions.length > 1 ? 's' : ''} from your draft.`,
          })
        }
      }
    } catch (_) {}
  }, [courseId, stage, moduleId])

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
    setQuestions(prev => [...prev, { questionText: '', options: ['', '', '', ''], correctAnswer: '' }])
  }

  function removeQuestion(index: number) {
    if (questions.length <= 1) return
    setQuestions(prev => prev.filter((_, i) => i !== index))
  }

  function updateQuestionText(index: number, value: string) {
    setQuestions(prev => prev.map((q, i) => i === index ? { ...q, questionText: value } : q))
    setFormErrors(prev => ({ ...prev, [`question_${index}`]: '' }))
  }

  function updateOption(qIndex: number, optIndex: number, value: string) {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex) return q
      const oldVal = q.options[optIndex]
      const newOptions = [...q.options]
      newOptions[optIndex] = value
      return {
        ...q,
        options: newOptions,
        correctAnswer: q.correctAnswer === oldVal && oldVal ? value : q.correctAnswer
      }
    }))
    setFormErrors(prev => ({ ...prev, [`options_${qIndex}`]: '', [`answer_${qIndex}`]: '' }))
  }

  function addOption(qIndex: number) {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex) return q
      return { ...q, options: [...q.options, ''] }
    }))
  }

  function removeOption(qIndex: number, optIndex: number) {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex || q.options.length <= 2) return q
      const removedText = q.options[optIndex]
      const newOptions = q.options.filter((_, oi) => oi !== optIndex)
      return {
        ...q,
        options: newOptions,
        correctAnswer: q.correctAnswer === removedText ? '' : q.correctAnswer
      }
    }))
  }

  function setCorrectAnswer(qIndex: number, answer: string) {
    setQuestions(prev => prev.map((q, i) => i === qIndex ? { ...q, correctAnswer: answer } : q))
    setFormErrors(prev => ({ ...prev, [`answer_${qIndex}`]: '' }))
  }

  // ── Smart Parser Engine ──────────────────────────────────────────────
  function parseQuizText(rawText: string): QuestionDraft[] {
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const parsed: QuestionDraft[] = []
    let currentQuestion: QuestionDraft | null = null

    const questionRegex = /^(?:(?:Q(?:uestion)?\s*)?(\d+)[\.\:\)]|\bQ\d+[\.\:\)])\s*(.+)/i
    const optionRegex = /^(?:\(?([A-Za-z])[\.\)\:\-]\s*|\b([A-Za-z])\s*[\.\)])\s*(.+)/
    const answerRegex = /^(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Key)\s*[\:\-\=]\s*(.+)/i

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // 1. Check if this line is the Answer
      const ansMatch = line.match(answerRegex)
      if (ansMatch && currentQuestion) {
        const rawAns = ansMatch[1].trim()
        const letterMatch = rawAns.match(/^\(?([A-Za-z])\)?[\.\:\)]?$/)
        if (letterMatch) {
          const letterIdx = letterMatch[1].toUpperCase().charCodeAt(0) - 65
          if (letterIdx >= 0 && letterIdx < currentQuestion.options.length) {
            currentQuestion.correctAnswer = currentQuestion.options[letterIdx]
          } else {
            currentQuestion.correctAnswer = rawAns
          }
        } else {
          const optLetterPrefix = rawAns.match(/^\(?([A-Za-z])\)?[\.\:\)]\s*(.+)/)
          if (optLetterPrefix) {
            currentQuestion.correctAnswer = optLetterPrefix[2].trim()
          } else {
            const matchOpt = currentQuestion.options.find(
              o => o.toLowerCase() === rawAns.toLowerCase() || o.toLowerCase().includes(rawAns.toLowerCase())
            )
            currentQuestion.correctAnswer = matchOpt || rawAns
          }
        }
        continue
      }

      // 2. Check if this line starts a new Question
      const qMatch = line.match(questionRegex)
      if (qMatch) {
        if (currentQuestion && currentQuestion.questionText && currentQuestion.options.filter(Boolean).length >= 2) {
          if (!currentQuestion.correctAnswer && currentQuestion.options.length > 0) {
            currentQuestion.correctAnswer = currentQuestion.options[0]
          }
          parsed.push(currentQuestion)
        }
        currentQuestion = {
          questionText: qMatch[2].trim(),
          options: [],
          correctAnswer: ''
        }
        continue
      }

      // 3. Check if this line is an Option (A, B, C, D, E...)
      const optMatch = line.match(optionRegex)
      if (optMatch && currentQuestion) {
        currentQuestion.options.push(optMatch[3].trim())
        continue
      }

      // 4. Continuation of question text or option
      if (currentQuestion && currentQuestion.options.length === 0) {
        currentQuestion.questionText += ' ' + line
      } else if (currentQuestion && currentQuestion.options.length > 0 && !currentQuestion.correctAnswer) {
        const lastIdx = currentQuestion.options.length - 1
        currentQuestion.options[lastIdx] += ' ' + line
      }
    }

    // Push final question
    if (currentQuestion && currentQuestion.questionText && currentQuestion.options.filter(Boolean).length >= 2) {
      if (!currentQuestion.correctAnswer && currentQuestion.options.length > 0) {
        currentQuestion.correctAnswer = currentQuestion.options[0]
      }
      parsed.push(currentQuestion)
    }

    return parsed
  }

  // Extract text from .docx via client-side ZIP inspection
  async function extractTextFromDocxFile(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer()
    const bytes = new Uint8Array(arrayBuffer)
    let offset = 0
    let docXmlText = ''

    while (offset < bytes.length - 30) {
      if (bytes[offset] === 0x50 && bytes[offset + 1] === 0x4b && bytes[offset + 2] === 0x03 && bytes[offset + 3] === 0x04) {
        const compressionMethod = bytes[offset + 8] | (bytes[offset + 9] << 8)
        const compressedSize = bytes[offset + 18] | (bytes[offset + 19] << 8) | (bytes[offset + 20] << 16) | (bytes[offset + 21] << 24)
        const fileNameLength = bytes[offset + 26] | (bytes[offset + 27] << 8)
        const extraFieldLength = bytes[offset + 28] | (bytes[offset + 29] << 8)
        
        const fileNameBytes = bytes.subarray(offset + 30, offset + 30 + fileNameLength)
        const fileName = new TextDecoder().decode(fileNameBytes)
        const fileDataStart = offset + 30 + fileNameLength + extraFieldLength
        
        if (fileName === 'word/document.xml') {
          const fileData = bytes.subarray(fileDataStart, fileDataStart + compressedSize)
          if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
            const ds = new DecompressionStream('deflate-raw')
            const writer = ds.writable.getWriter()
            writer.write(fileData)
            writer.close()
            docXmlText = await new Response(ds.readable).text()
          } else if (compressionMethod === 0) {
            docXmlText = new TextDecoder().decode(fileData)
          }
          break
        }
        offset = fileDataStart + compressedSize
      } else {
        offset++
      }
    }

    if (!docXmlText) {
      throw new Error('Could not extract document content. Please try copying and pasting the text directly.')
    }

    const parser = new DOMParser()
    const xmlDoc = parser.parseFromString(docXmlText, 'application/xml')
    const paragraphs = xmlDoc.getElementsByTagName('w:p')
    const lines: string[] = []

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i]
      let pText = ''
      const tNodes = p.getElementsByTagName('w:t')
      for (let j = 0; j < tNodes.length; j++) {
        pText += tNodes[j].textContent || ''
      }
      if (pText.trim()) {
        lines.push(pText.trim())
      }
    }

    return lines.join('\n')
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setImportFileName(file.name)
    setIsParsingDoc(true)
    setParseStatusMsg(null)

    try {
      let extractedText = ''
      if (file.name.endsWith('.docx')) {
        extractedText = await extractTextFromDocxFile(file)
      } else {
        extractedText = await file.text()
      }
      setImportText(extractedText)
      setParseStatusMsg({ type: 'success', text: `Extracted text from "${file.name}". Click "Render & Populate Quiz" below!` })
    } catch (err: any) {
      console.error(err)
      setParseStatusMsg({ type: 'error', text: err?.message || 'Failed to read file. Please paste text directly.' })
    } finally {
      setIsParsingDoc(false)
    }
  }

  function handleRenderQuestions() {
    if (!importText.trim()) {
      setParseStatusMsg({ type: 'error', text: 'Please paste quiz text or upload a Word document first.' })
      return
    }

    const parsed = parseQuizText(importText)
    if (parsed.length === 0) {
      setParseStatusMsg({
        type: 'error',
        text: 'Could not find any structured questions. Please ensure questions are numbered (e.g. 1., 2.) with options (a., b., c.).'
      })
      return
    }

    // Fill each parsed question with minimum 4 option placeholders if less
    const finalized = parsed.map((q) => {
      const rawOptions = Array.isArray(q?.options) ? q.options : []
      const options = [...rawOptions]
      while (options.length < 4) {
        options.push('')
      }
      return {
        ...q,
        questionText: q?.questionText || '',
        options,
        correctAnswer: q?.correctAnswer || options[0] || '',
      }
    })

    setQuestions(finalized)
    setFormErrors({})
    setParseStatusMsg({
      type: 'success',
      text: `Successfully populated ${parsed.length} question${parsed.length > 1 ? 's' : ''}! Review below and click "Save Quiz".`
    })
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {}
    questions.forEach((q, i) => {
      if (!q.questionText.trim()) {
        errors[`question_${i}`] = 'Question text is required'
      }
      const filledOptions = q.options.map(o => o.trim()).filter(Boolean)
      if (filledOptions.length < 2) {
        errors[`options_${i}`] = 'At least two non-empty options are required'
      }
      if (!q.correctAnswer || !filledOptions.includes(q.correctAnswer.trim())) {
        errors[`answer_${i}`] = 'Please select a valid correct answer from your options'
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
    const storageKey = `nafdac_draft_quiz_${courseId}_${stage}_${moduleId || 'main'}`
    try {
      // Save draft immediately to prevent data loss if the server was recently redeployed
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ questions }))
      } catch (_) {}

      const formData = new FormData(e.currentTarget)
      const actionFn = createAction || createPrePostTestAction
      await actionFn(courseId, stage, formData)

      // Clear draft on successful save
      try {
        sessionStorage.removeItem(storageKey)
      } catch (_) {}

      setIsOpen(false)
      setQuestions([{ questionText: '', options: ['', '', '', ''], correctAnswer: '' }])
      setImportText('')
      setImportFileName('')
      setParseStatusMsg(null)
      setFormErrors({})
      router.refresh()
    } catch (err: any) {
      console.error('Failed to save quiz:', err)
      if (err?.message?.includes('Server Action') || err?.message?.includes('not found')) {
        alert('A platform update was deployed while you were editing. Your questions have been saved! Clicking OK will reload the page and restore them automatically.')
        window.location.reload()
        return
      }
      alert(err?.message || 'Failed to save quiz. Please try again.')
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
          onClick={handleToggleOpen}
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
                defaultValue={existingTitle || defaultTitle} 
                placeholder="Assessment Title" 
              />
            </div>
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-pass-${stage}-${moduleId || 'global'}`}>Pass Score (%)</label>
              <input 
                id={`quiz-pass-${stage}-${moduleId || 'global'}`}
                name="passScore" 
                type="number" 
                min="0" 
                max="100" 
                defaultValue={existingPassScore ?? (stage === 'PRE_TEST' ? 0 : 70)} 
                aria-describedby={`pass-score-help-${stage}`}
              />
              <p id={`pass-score-help-${stage}`} style={{ color: '#64748b', marginTop: '0.25rem', fontSize: '0.75rem' }}>
                {stage === 'PRE_TEST' ? 'Pre-test only requires completion, not passing' : 'Learners must achieve this score to pass'}
              </p>
            </div>
          </div>

          <div className="form-grid-2" style={{ marginTop: '1rem' }}>
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-attempts-${stage}-${moduleId || 'global'}`}>Max Attempts</label>
              <input 
                id={`quiz-attempts-${stage}-${moduleId || 'global'}`}
                name="maxAttempts" 
                type="number" 
                min="1" 
                defaultValue={existingMaxAttempts ?? ''}
                placeholder="Unlimited" 
                aria-describedby={`attempts-help-${stage}`}
              />
              <p id={`attempts-help-${stage}`} style={{ color: '#64748b', marginTop: '0.25rem', fontSize: '0.75rem' }}>Leave empty for unlimited attempts</p>
            </div>
            <div className="premium-input-wrap">
              <label htmlFor={`quiz-instructions-${stage}-${moduleId || 'global'}`}>Instructions (optional)</label>
              <input 
                id={`quiz-instructions-${stage}-${moduleId || 'global'}`}
                name="instructions" 
                defaultValue={existingInstructions ?? ''}
                placeholder="Read each question carefully..." 
              />
            </div>
          </div>

          {/* ── SMART WORD DOC / TEXT IMPORTER ───────────────────────────── */}
          <div style={{
            marginTop: '1.5rem',
            padding: '1.25rem',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(6, 78, 59, 0.04) 0%, rgba(13, 131, 194, 0.06) 100%)',
            border: '1.5px dashed #059669',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                
                <div>
                  <strong style={{ fontSize: '0.95rem', color: '#064e3b' }}>Smart Question Importer (Word Doc / Paste Text)</strong>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>
                    Upload your Word document (.docx) or paste questions directly. Click &quot;Render &amp; Populate Quiz&quot; to build all questions automatically!
                  </p>
                </div>
              </div>

              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".docx,.txt"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="premium-btn-secondary"
                  disabled={isParsingDoc}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', whiteSpace: 'nowrap' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.3rem' }}>
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" y1="3" x2="12" y2="15"></line>
                  </svg>
                  {isParsingDoc ? 'Reading Word Doc...' : importFileName ? `Uploaded: ${importFileName}` : 'Upload Word Doc (.docx)'}
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={importText}
              onChange={e => setImportText(e.target.value)}
              placeholder="Paste your questions here, e.g.:&#10;1. Who is responsible for the drafting or reviewing of Regulations?&#10;a. Head of Regulatory Affairs Committee (RAC)&#10;b. DG-NAFDAC&#10;c. Members RAC&#10;d. SA-DG&#10;e. PA-DG&#10;Ans: Members RAC"
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.82rem',
                fontFamily: 'monospace',
                backgroundColor: '#ffffff',
                lineHeight: 1.4
              }}
            />

            {parseStatusMsg && (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 500,
                backgroundColor: parseStatusMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                color: parseStatusMsg.type === 'success' ? '#059669' : '#ef4444',
                border: `1px solid ${parseStatusMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`
              }}>
                {parseStatusMsg.text}
              </div>
            )}

            <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              {importText && (
                <button
                  type="button"
                  onClick={() => { setImportText(''); setImportFileName(''); setParseStatusMsg(null) }}
                  className="premium-btn-secondary"
                  style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleRenderQuestions}
                className="premium-btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #059669 0%, #0d83c2 100%)',
                  fontSize: '0.82rem',
                  padding: '0.45rem 1rem'
                }}
              >
                Render &amp; Populate Quiz
              </button>
            </div>
          </div>

          {/* ── QUESTIONS LIST ────────────────────────────────────────────── */}
          <div className="quiz-questions-list" style={{ marginTop: '1.5rem' }}>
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
            {questions.map((q, qIndex) => (
              <div key={qIndex} className="quiz-question-card" style={{ 
                borderColor: formErrors[`question_${qIndex}`] || formErrors[`answer_${qIndex}`] || formErrors[`options_${qIndex}`] ? '#ef4444' : undefined,
                backgroundColor: formErrors[`question_${qIndex}`] || formErrors[`answer_${qIndex}`] || formErrors[`options_${qIndex}`] ? '#fef2f2' : undefined
              }}>
                <div className="quiz-question-header">
                  <span className="question-number">
                    <span style={{ fontSize: '0.7rem', color: '#64748b', marginRight: '0.25rem' }}>QUESTION</span>
                    {qIndex + 1}
                  </span>
                  {questions.length > 1 && (
                    <button 
                      type="button" 
                      className="quiz-remove-btn" 
                      onClick={() => removeQuestion(qIndex)}
                      aria-label={`Remove question ${qIndex + 1}`}
                      title="Remove question"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                  )}
                </div>

                {formErrors[`question_${qIndex}`] && (
                  <div role="alert" style={{ fontSize: '0.75rem', color: '#ef4444', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><polyline points="12 16 12.01 16"></polyline></svg>
                    {formErrors[`question_${qIndex}`]}
                  </div>
                )}

                <div className="premium-input-wrap">
                  <label htmlFor={`question-${qIndex}`}>Question Text *</label>
                  <textarea
                    id={`question-${qIndex}`}
                    name={`questionText_${qIndex}`}
                    required
                    aria-required="true"
                    aria-invalid={!!formErrors[`question_${qIndex}`]}
                    rows={2}
                    value={q.questionText}
                    onChange={e => updateQuestionText(qIndex, e.target.value)}
                    placeholder="Who is responsible for the drafting or reviewing of Regulations?"
                    style={{
                      borderColor: formErrors[`question_${qIndex}`] ? '#ef4444' : undefined,
                      backgroundColor: formErrors[`question_${qIndex}`] ? '#fef2f2' : undefined
                    }}
                  />
                </div>

                {formErrors[`options_${qIndex}`] && (
                  <div role="alert" style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><polyline points="12 16 12.01 16"></polyline></svg>
                    {formErrors[`options_${qIndex}`]}
                  </div>
                )}

                {/* Dynamic Options Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem', marginTop: '0.75rem' }}>
                  {q.options.map((opt, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx)
                    return (
                      <div key={optIdx} className="premium-input-wrap">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <label style={{ margin: 0, fontWeight: 600, fontSize: '0.85rem' }}>
                            Option {letter} {optIdx >= 2 ? '(optional)' : '*'}
                          </label>
                          {q.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeOption(qIndex, optIdx)}
                              style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', padding: '0 0.25rem' }}
                              title={`Remove Option ${letter}`}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input 
                          name={`option_${qIndex}_${optIdx}`}
                          required={optIdx < 2} 
                          value={opt} 
                          onChange={e => updateOption(qIndex, optIdx, e.target.value)} 
                          placeholder={`Option ${letter} value...`} 
                        />
                      </div>
                    )
                  })}
                </div>

                <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-start' }}>
                  <button
                    type="button"
                    onClick={() => addOption(qIndex)}
                    className="premium-btn-secondary"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                  >
                    + Add Option ({String.fromCharCode(65 + q.options.length)})
                  </button>
                </div>

                {formErrors[`answer_${qIndex}`] && (
                  <div role="alert" style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><polyline points="12 16 12.01 16"></polyline></svg>
                    {formErrors[`answer_${qIndex}`]}
                  </div>
                )}

                <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                  <label>Correct Answer *</label>
                  <select
                    name={`correctAnswer_${qIndex}`}
                    required
                    value={q.correctAnswer}
                    onChange={e => setCorrectAnswer(qIndex, e.target.value)}
                  >
                    <option value="">Select correct answer...</option>
                    {q.options.map((opt, optIdx) => {
                      const trimmed = opt.trim()
                      if (!trimmed) return null
                      const letter = String.fromCharCode(65 + optIdx)
                      return (
                        <option key={optIdx} value={trimmed}>
                          Option {letter}: {trimmed}
                        </option>
                      )
                    })}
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
