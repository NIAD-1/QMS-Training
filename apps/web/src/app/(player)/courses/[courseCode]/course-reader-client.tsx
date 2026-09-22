'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import { markLessonProgressAction, submitAssessmentAction, updateWatchProgressAction, resetCourseProgressAction } from '@/modules/learning/actions'
import type { CourseModuleView, CourseTrainingPhase, LessonView, LessonProgressState, PrePostTestView, Certificate, Assessment } from '@/modules/courses/types'
import { SmartDeckPlayer } from './smart-deck-player'
import { PptxViewerClient } from './pptx-viewer-client'
import { SectionViewerClient } from './section-viewer-client'
import { AntiSkipVideoPlayer } from './anti-skip-video-player'
import { FloatingAudioPlayer } from '@/components/floating-audio-player'
import { LessonCommentsClient } from './lesson-comments-client'

type Props = {
  courseId: string
  courseCode: string
  courseTitle: string
  courseDescription: string
  courseCategory: string | null
  courseObjectives: string[]
  isMandatory: boolean
  defaultDeadlineDays: number | null
  modules: CourseModuleView[]
  progress: { percent: number; label: string }
  currentPhase: CourseTrainingPhase
  lastActiveLessonId?: string | null
  preTest: PrePostTestView | null
  postTest: PrePostTestView | null
  certificate: Certificate | null
  isPreviewMode?: boolean
  currentUser?: {
    id: string
    name: string
    role: string
    department?: string | null
  }
}

type FlatLesson = LessonView & {
  moduleTitle: string
  moduleId: string
  moduleIndex: number
  moduleSortOrder: number
  isLocked: boolean
}

function cleanModuleTitle(rawTitle: string | null | undefined): string {
  if (!rawTitle) return ''
  return rawTitle.replace(/^Module\s*\d+\s*[:\-–—]?\s*/i, '').trim() || rawTitle
}

function extractFrameUrl(value: string | null) {
  if (!value) return null
  const srcMatch = value.match(/src=["']([^"']+)["']/i)
  return srcMatch?.[1] ?? value
}

function readingParagraphs(content: string | null, fallback: string | null) {
  const source = content || fallback || 'Review the available material, then mark the section complete to continue.'
  return source.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
}

function safeOptionString(opt: any): string {
  if (typeof opt === 'string') return opt.trim()
  if (typeof opt === 'number') return String(opt)
  if (opt && typeof opt === 'object') {
    return (opt.text || opt.label || opt.option || opt.value || opt.title || JSON.stringify(opt)).trim()
  }
  return String(opt ?? '').trim()
}

function parseAnswerOptions(raw: any): string[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw.map(safeOptionString).filter(Boolean)
  }
  if (typeof raw === 'object') {
    return Object.values(raw).map(safeOptionString).filter(Boolean)
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.map(safeOptionString).filter(Boolean)
      }
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.values(parsed).map(safeOptionString).filter(Boolean)
      }
      return [raw.trim()]
    } catch {
      return raw.split('\n').map((s) => s.trim()).filter(Boolean)
    }
  }
  return []
}

function getIframeSrcDoc(rawHtml: string): string {
  if (!rawHtml) return ''
  const isFullHtml = /<!doctype|<html/i.test(rawHtml)

  const scrollHelper = `
    <script>
      (function() {
        function initInteractiveFeatures() {
          var cues = document.querySelectorAll('.scroll-cue, [data-action="scroll-to-begin"], a[href="#objectives"], a[href="#stage1"]');
          cues.forEach(function(el) {
            el.style.cursor = 'pointer';
            el.style.userSelect = 'none';
            el.setAttribute('title', 'Click to begin reading');
            el.addEventListener('click', function(e) {
              e.preventDefault();
              var target = document.querySelector('main section, #objectives, .reveal, section');
              if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
              } else {
                window.scrollBy({ top: window.innerHeight * 0.85, behavior: 'smooth' });
              }
            });
          });
          document.documentElement.style.scrollBehavior = 'smooth';
        }

        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', initInteractiveFeatures);
        } else {
          initInteractiveFeatures();
        }
      })();
    </script>
  `

  if (isFullHtml) {
    if (rawHtml.includes('</body>')) {
      return rawHtml.replace('</body>', `${scrollHelper}</body>`)
    }
    return rawHtml + scrollHelper
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      padding: 1.5rem;
      font-family: "IBM Plex Sans", system-ui, -apple-system, sans-serif;
      color: #16263B;
      background: #ffffff;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  ${rawHtml}
  ${scrollHelper}
</body>
</html>`
}

// ── Assessment Panel (used for pre-test, module quiz, and post-test) ──
function AssessmentPanel({
  courseId,
  test,
  label,
  continueLabel,
  onComplete,
}: {
  courseId: string
  test: PrePostTestView | (Assessment & { isPassed?: boolean; bestScore?: number | null; attemptCount?: number })
  label: string
  continueLabel?: string
  onComplete: (res: { passed: boolean; score: number; certificate?: any }) => void
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<{ passed: boolean; score: number; certificate?: any } | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Auto-restore saved answers across page reloads or background deployments
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(`qms_answers_${test.id}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setAnswers(parsed)
          setResult(null)
          setSubmitError(null)
          return
        }
      }
    } catch {}
    setAnswers({})
    setResult(null)
    setSubmitError(null)
  }, [test.id])

  const handleSelectAnswer = (qId: string, val: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [qId]: val }
      try {
        sessionStorage.setItem(`qms_answers_${test.id}`, JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const questions = useMemo(() => {
    return (test.questions || []).filter((q: any) => q && (q.questionText || typeof q === 'string'))
  }, [test.questions])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    startTransition(async () => {
      try {
        let res: any = null
        try {
          res = await submitAssessmentAction(courseId, test.id, answers)
        } catch (actionErr: any) {
          console.warn('Server Action unavailable (likely build deployment skew), falling back to REST endpoint:', actionErr)
          const apiRes = await fetch('/api/learning/submit-assessment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ courseId, assessmentId: test.id, answers }),
          })
          if (apiRes.ok) {
            res = await apiRes.json()
          } else {
            throw actionErr
          }
        }

        if (res && res.success) {
          try {
            sessionStorage.removeItem(`qms_answers_${test.id}`)
          } catch {}
          setResult({ passed: res.passed, score: res.score, certificate: res.certificate })
        } else {
          setSubmitError(res?.error || 'Unable to submit assessment. Please try again.')
        }
      } catch (err: any) {
        console.error('Submit assessment error:', err)
        if (
          err?.message?.includes('was not found on the server') ||
          err?.message?.includes('failed-to-find-server-action')
        ) {
          setSubmitError('A new system update was published. Please refresh the page; your answers will remain saved.')
        } else {
          setSubmitError(err?.message || 'A network error occurred while submitting. Please try again.')
        }
      }
    })
  }

  // Graceful fallback if assessment has no questions configured
  if (questions.length === 0) {
    return (
      <div className="phase-gate-panel">
        <div className="phase-gate-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--brand-green-600)" strokeWidth="1.5"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <h2 className="phase-gate-title">{label}</h2>
        <p className="phase-gate-subtitle">{test.title || 'Course Assessment'}</p>
        <div style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '10px',
          padding: '1.25rem',
          margin: '1.5rem 0',
          color: '#166534',
          fontSize: '0.92rem',
          lineHeight: 1.5,
          textAlign: 'center',
        }}>
          <strong>Requirement Fulfilled:</strong> All required lesson content has been completed. There are no additional assessment questions required. You may proceed immediately to finish and claim your certificate.
        </div>
        <button
          type="button"
          className="button-complete-continue"
          onClick={() => onComplete({ passed: true, score: 100 })}
        >
          {continueLabel || 'Proceed to Certificate 🎓'}
        </button>
      </div>
    )
  }

  return (
    <div className="phase-gate-panel">
      <div className="phase-gate-icon">
        {label.includes('Pre-Test') ? (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue-500)" strokeWidth="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
        ) : (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--brand-green-600)" strokeWidth="1.5"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        )}
      </div>
      <h2 className="phase-gate-title">{label}</h2>
      <p className="phase-gate-subtitle">{test.title}</p>

      {result ? (
        <div className="assessment-result">
          <div className={`result-badge ${result.passed ? 'passed' : 'failed'}`}>
            <span className="result-score">{result.score}%</span>
            <span className="result-label">{result.passed ? 'Passed!' : 'Not Passed'}</span>
          </div>
          {label.includes('Pre-Test') ? (
            <p className="result-message">Thank you for completing the pre-test. You may now proceed to the training content.</p>
          ) : result.passed ? (
            <p className="result-message">Congratulations! You have successfully passed {label}.</p>
          ) : (
            <p className="result-message">You need {test.passScore}% to pass. Please review the lesson material and try again.</p>
          )}
          <button
            className="button-complete-continue"
            onClick={() => {
              if (label.includes('Pre-Test') || result.passed) {
                onComplete(result)
              } else {
                setResult(null)
                setAnswers({})
              }
            }}
          >
            {label.includes('Pre-Test') || result.passed ? (continueLabel || 'Continue →') : 'Try Again'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="assessment-form">
          {test.instructions && <p className="assessment-instructions">{test.instructions}</p>}
          <div className="assessment-meta-bar">
            <span>{questions.length} question{questions.length !== 1 ? 's' : ''}</span>
            <span>Pass score: {test.passScore}%</span>
            {test.maxAttempts && <span>Max attempts: {test.maxAttempts}</span>}
          </div>

          {submitError && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              color: '#991b1b',
              fontSize: '0.88rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
            }}>
              <span>{submitError}</span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🔄 Refresh Page
              </button>
            </div>
          )}

          {questions.map((q: any, i: number) => {
            const rawOpts = parseAnswerOptions(q.answerOptions)
            const options = rawOpts.length > 0 ? rawOpts : ['True', 'False']

            return (
              <div key={q.id || i} className="assessment-question-card">
                <p className="question-text"><span className="q-num">{i + 1}.</span> {q.questionText}</p>
                <div className="question-options">
                  {options.map((optStr: string, j: number) => (
                    <label key={j} className={`option-label ${answers[q.id] === optStr ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name={q.id}
                        value={optStr}
                        checked={answers[q.id] === optStr}
                        onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                        required
                      />
                      <span className="option-letter">{String.fromCharCode(65 + j)}</span>
                      <span>{optStr}</span>
                    </label>
                  ))}
                </div>
              </div>
            )
          })}

          <button type="submit" className="button-complete-continue" disabled={isPending}>
            {isPending ? 'Submitting...' : `Submit ${label}`}
          </button>
        </form>
      )}
    </div>
  )
}

async function safeUpdateWatchProgress(lessonId: string, courseId: string, watchSeconds: number) {
  try {
    await updateWatchProgressAction(lessonId, courseId, watchSeconds)
  } catch {
    try {
      await fetch('/api/learning/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'WATCH_UPDATE', courseId, lessonId, watchSeconds }),
      })
    } catch {}
  }
}

async function safeMarkLessonProgress(courseId: string, lessonId: string, status: LessonProgressState, watchSeconds?: number) {
  try {
    return await markLessonProgressAction(courseId, lessonId, status, watchSeconds)
  } catch {
    try {
      const res = await fetch('/api/learning/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MARK_PROGRESS', courseId, lessonId, status, watchSeconds }),
      })
      return await res.json()
    } catch (fallbackErr) {
      throw fallbackErr
    }
  }
}

// ── Main Course Reader ──
export function CourseReaderClient({
  courseId,
  courseCode,
  courseTitle,
  courseDescription,
  courseCategory,
  courseObjectives,
  isMandatory,
  defaultDeadlineDays,
  modules,
  progress,
  currentPhase,
  lastActiveLessonId = null,
  preTest,
  postTest,
  certificate,
  isPreviewMode = false,
  currentUser,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [phase, setPhase] = useState(currentPhase)
  const [localCertificate, setLocalCertificate] = useState<Certificate | null>(certificate)
  const [viewMode, setViewMode] = useState<'OVERVIEW' | 'PLAYER'>(() => {
    if (isPreviewMode) return 'PLAYER'
    // If user is already in training phase or has completed pre-test / made progress, go straight to PLAYER!
    if (currentPhase === 'TRAINING' || progress.percent > 0 || preTest?.isCompleted) return 'PLAYER'
    return 'OVERVIEW'
  })
  const [detectedVideoDuration, setDetectedVideoDuration] = useState<number | null>(null)
  const [playerTab, setPlayerTab] = useState<'CONTENT' | 'DISCUSSION'>('CONTENT')

  const [canComplete, setCanComplete] = useState(false)
  const [watchedSeconds, setWatchedSeconds] = useState(0)
  const [scrollPercent, setScrollPercent] = useState(0)
  const readingRef = useRef<HTMLDivElement>(null)
  const watchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastSavedWatchSecsRef = useRef<number>(0)

  const [localStatuses, setLocalStatuses] = useState<Record<string, LessonProgressState>>({})
  const [passedQuizzes, setPassedQuizzes] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    modules.forEach((mod) => {
      mod.assessments?.forEach((a) => {
        if (a.isPassed) initial[a.id] = true
      })
    })
    return initial
  })

  const [unlockedModuleIds, setUnlockedModuleIds] = useState<Set<string>>(() => {
    const unlocked = new Set<string>()
    if (isPreviewMode) {
      modules.forEach((m) => unlocked.add(m.id))
      return unlocked
    }
    if (modules[0]) unlocked.add(modules[0].id)
    modules.forEach((m) => {
      if (!m.isLocked) unlocked.add(m.id)
    })
    return unlocked
  })

  // Keep unlockedModuleIds in sync whenever server sends fresh module props
  useEffect(() => {
    setUnlockedModuleIds((prev) => {
      const next = new Set(prev)
      if (isPreviewMode) {
        modules.forEach((m) => next.add(m.id))
        return next
      }
      if (modules[0]) next.add(modules[0].id)
      modules.forEach((m) => {
        if (!m.isLocked) next.add(m.id)
      })
      return next
    })
  }, [modules, isPreviewMode])

  const flatLessons = useMemo<FlatLesson[]>(() => {
    return modules.flatMap((module, mIdx) => (
      module.lessons.map((lesson) => ({
        ...lesson,
        moduleTitle: module.title,
        moduleId: module.id,
        moduleIndex: mIdx,
        moduleSortOrder: module.sortOrder,
        isLocked: isPreviewMode ? false : (!unlockedModuleIds.has(module.id) && module.isLocked),
      }))
    ))
  }, [modules, unlockedModuleIds, isPreviewMode])

  const firstAvailableLesson = flatLessons.find((l) => !l.isLocked)
  const firstIncompleteLesson = flatLessons.find((l) => !l.isLocked && (localStatuses[l.id] ?? l.progressStatus) !== 'COMPLETED')
  const [activeLessonId, setActiveLessonId] = useState<string | null>(() => {
    // 1. Cross-Device Server Record: Check if the database has a recently viewed lesson for this user across any device
    if (lastActiveLessonId) {
      const serverMatch = flatLessons.find((l) => l.id === lastActiveLessonId && !l.isLocked)
      if (serverMatch) return serverMatch.id
    }
    // 2. Local device fallback: Check if user was previously on a specific unlocked lesson in this device
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(`nafdac_qms_last_active_lesson_${courseId}`)
        if (saved) {
          const match = flatLessons.find((l) => l.id === saved && !l.isLocked)
          if (match) return match.id
        }
      } catch {}
    }
    // 3. Otherwise pick in-progress lesson or first incomplete
    const inProgress = flatLessons.find((l) => !l.isLocked && (localStatuses[l.id] ?? l.progressStatus) === 'IN_PROGRESS')
    if (inProgress) return inProgress.id
    return (firstIncompleteLesson ?? firstAvailableLesson)?.id ?? flatLessons[0]?.id ?? null
  })
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null)
  const [isResetting, setIsResetting] = useState(false)
  const [isPresentationExpanded, setIsPresentationExpanded] = useState(false)

  // Persist active lesson ID to localStorage
  useEffect(() => {
    if (activeLessonId && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`nafdac_qms_last_active_lesson_${courseId}`, activeLessonId)
      } catch {}
    }
  }, [activeLessonId, courseId])

  // Reset detected video duration when active lesson changes
  useEffect(() => {
    setDetectedVideoDuration(null)
    setPlayerTab('CONTENT')
  }, [activeLessonId])

  // Search across ALL module assessments so activeQuiz is NEVER null if activeQuizId is set
  const activeQuiz = activeQuizId
    ? (modules.flatMap((m) => m.assessments || []).find((a) => a.id === activeQuizId) ?? null)
    : null
  const activeLesson = activeLessonId ? (flatLessons.find((l) => l.id === activeLessonId) ?? flatLessons[0] ?? null) : null
  const activeModule = activeQuizId
    ? (modules.find((m) => m.assessments?.some((a) => a.id === activeQuizId)) ?? modules[0])
    : (modules.find((m) => m.id === activeLesson?.moduleId) ?? modules[0])
  const activeModIdx = modules.findIndex((m) => m.id === activeModule?.id)

  // Self-healing recovery: never get trapped on blank screen or missing lesson/quiz
  useEffect(() => {
    if (phase === 'TRAINING' && !activeLesson && !activeQuiz && flatLessons.length > 0) {
      const fallback = firstIncompleteLesson ?? firstAvailableLesson ?? flatLessons[0]
      if (fallback) {
        setActiveLessonId(fallback.id)
        setActiveQuizId(null)
      }
    }
  }, [phase, activeLesson, activeQuiz, flatLessons, firstIncompleteLesson, firstAvailableLesson])

  // Synchronize phase with incoming server prop if currentPhase changes (e.g. from router.refresh())
  useEffect(() => {
    if (currentPhase) {
      setPhase(currentPhase)
    }
  }, [currentPhase])

  // Scroll to top on major phase changes
  useEffect(() => {
    if (phase === 'POST_TEST' || phase === 'COMPLETED' || phase === 'PRE_TEST') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [phase])

  async function handleResetProgress() {
    if (!window.confirm('Are you sure you want to reset your progress and assessment attempts for this course? You will start fresh from 0% with the Pre-Test.')) {
      return
    }
    setIsResetting(true)
    try {
      const res = await resetCourseProgressAction(courseId)
      if (res.success) {
        window.location.reload()
      } else {
        alert(res.error || 'Failed to reset progress.')
      }
    } catch {
      alert('Error resetting course progress.')
    } finally {
      setIsResetting(false)
    }
  }

  const currentModIdx = activeModIdx >= 0 ? activeModIdx : 0
  const currentModule = modules[currentModIdx] || modules[0]
  const currentLessonIdxInMod = currentModule?.lessons?.findIndex((l) => l.id === activeLesson?.id) ?? -1
  const nextLessonInModule = currentLessonIdxInMod >= 0 && currentLessonIdxInMod < (currentModule?.lessons?.length ?? 0) - 1
    ? currentModule.lessons[currentLessonIdxInMod + 1]
    : null

  const moduleQuiz = currentModule?.assessments?.find((a) => a.stage === 'MODULE_QUIZ') || null
  const isModuleQuizPassed = moduleQuiz ? (passedQuizzes[moduleQuiz.id] ?? moduleQuiz.isPassed) : true
  const nextModule = modules[currentModIdx + 1] || null

  const prevLessonIdRef = useRef<string | null>(null)
  const prevQuizIdRef = useRef<string | null>(null)

  useEffect(() => {
    const isNewSection = prevLessonIdRef.current !== activeLessonId || prevQuizIdRef.current !== activeQuizId
    if (!isNewSection) return

    prevLessonIdRef.current = activeLessonId
    prevQuizIdRef.current = activeQuizId

    const initWatched = activeLesson ? (activeLesson.watchSeconds ?? 0) : 0
    lastSavedWatchSecsRef.current = initWatched
    setCanComplete(false)
    setWatchedSeconds(initWatched)
    setScrollPercent(0)
    if (watchIntervalRef.current) {
      clearInterval(watchIntervalRef.current)
      watchIntervalRef.current = null
    }

    if (!activeLesson) return

    const status = localStatuses[activeLesson.id] ?? activeLesson.progressStatus
    const requiredDurationSecs = Math.max(10, (activeLesson.durationMinutes ?? 1) * 60 * 0.95)

    if (status === 'COMPLETED' || initWatched >= requiredDurationSecs) {
      setCanComplete(true)
      return
    }

    // 1. Reading and Document modules: enforce minimum scheduled reading engagement
    if (activeLesson.lessonType === 'READING' || activeLesson.lessonType === 'DOCUMENT') {
      let elapsed = initWatched
      watchIntervalRef.current = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return
        elapsed += 1
        setWatchedSeconds(elapsed)
        if (activeLesson.id && elapsed > 0 && Math.abs(elapsed - lastSavedWatchSecsRef.current) >= 15) {
          lastSavedWatchSecsRef.current = elapsed
          safeUpdateWatchProgress(activeLesson.id, courseId, elapsed)
        }
        if (elapsed >= requiredDurationSecs) {
          setCanComplete(true)
        }
      }, 1000)
    }

    // 2. Generic other content
    if (activeLesson.lessonType !== 'VIDEO' && activeLesson.lessonType !== 'READING' && activeLesson.lessonType !== 'DOCUMENT' && activeLesson.lessonType !== 'SLIDE_DECK') {
      let elapsed = initWatched
      watchIntervalRef.current = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return
        elapsed += 1
        setWatchedSeconds(elapsed)
        if (elapsed >= 10) {
          setCanComplete(true)
          if (watchIntervalRef.current) {
            clearInterval(watchIntervalRef.current)
            watchIntervalRef.current = null
          }
        }
      }, 1000)
    }

    return () => {
      if (watchIntervalRef.current) {
        clearInterval(watchIntervalRef.current)
        watchIntervalRef.current = null
      }
    }
  }, [activeLessonId, activeQuizId, activeLesson, localStatuses, courseId])

  const handleReadingScroll = useCallback(() => {
    const el = readingRef.current
    if (!el || !activeLesson) return
    const percent = Math.round(((el.scrollTop + el.clientHeight) / el.scrollHeight) * 100)
    setScrollPercent(percent)
    const required = Math.max(10, (activeLesson.durationMinutes ?? 1) * 60 * 0.95)
    if (percent >= 85 && watchedSeconds >= required) {
      setCanComplete(true)
    }
  }, [activeLesson, watchedSeconds])

  const handleVideoProgress = useCallback((elapsed: number, actualDurationSecs?: number) => {
    setWatchedSeconds(elapsed)
    if (actualDurationSecs && actualDurationSecs > 0) {
      setDetectedVideoDuration((prev) => (prev !== actualDurationSecs ? actualDurationSecs : prev))
    }
    if (activeLesson?.id && elapsed > 0) {
      if (Math.abs(elapsed - lastSavedWatchSecsRef.current) >= 6) {
        lastSavedWatchSecsRef.current = elapsed
        safeUpdateWatchProgress(activeLesson.id, courseId, Math.floor(elapsed))
      }
    }
    // Dynamic unlock: unlock as the video ends (>= 98% of actual video runtime)
    const effectiveDur = (actualDurationSecs && actualDurationSecs > 0)
      ? actualDurationSecs
      : ((activeLesson?.durationMinutes ?? 1) * 60)
    if (elapsed >= effectiveDur * 0.98) {
      setCanComplete(true)
    }
  }, [activeLesson?.id, activeLesson?.durationMinutes, courseId])

  // Flush exact playback second to the database whenever tab is closed or user navigates away
  useEffect(() => {
    const flushWatchProgress = () => {
      if (activeLesson?.id && watchedSeconds > 0) {
        safeUpdateWatchProgress(activeLesson.id, courseId, Math.floor(watchedSeconds))
      }
    }
    window.addEventListener('beforeunload', flushWatchProgress)
    window.addEventListener('pagehide', flushWatchProgress)
    return () => {
      window.removeEventListener('beforeunload', flushWatchProgress)
      window.removeEventListener('pagehide', flushWatchProgress)
    }
  }, [activeLesson?.id, courseId, watchedSeconds])

  const handleVideoComplete = useCallback(() => {
    setCanComplete(true)
  }, [])

  const totalDurationMinutes = flatLessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0)
  const formattedTotalDuration = totalDurationMinutes > 0
    ? (totalDurationMinutes < 60 ? `${totalDurationMinutes} mins` : `${Math.floor(totalDurationMinutes / 60)}h ${totalDurationMinutes % 60}m`)
    : 'Self-Paced'

  const objectivesList = courseObjectives.length > 0 ? courseObjectives : [
    'Understand NAFDAC QMS regulatory compliance and quality assurance guidelines.',
    'Master operational protocols through interactive readings and video demonstrations.',
    'Pass module phase gates and final post-test assessment to earn your official NAFDAC Certificate.',
  ]

  function openLesson(lesson: LessonView, modId: string) {
    if (phase !== 'TRAINING' && !isPreviewMode) return
    if (phase !== 'TRAINING' && isPreviewMode) {
      setPhase('TRAINING')
    }
    setActiveLessonId(lesson.id)
    setActiveQuizId(null)
  }

  function openQuiz(quizId: string) {
    if (phase !== 'TRAINING' && !isPreviewMode) return
    if (phase !== 'TRAINING' && isPreviewMode) {
      setPhase('TRAINING')
    }
    setActiveQuizId(quizId)
    setActiveLessonId(null)
  }

  function completeLesson() {
    if (!activeLesson) return

    const completedLessonId = activeLesson.id
    const currentWatched = watchedSeconds

    // 1. INSTANT OPTIMISTIC NAVIGATION: Update UI synchronously (0ms delay)
    setLocalStatuses((prev) => ({ ...prev, [completedLessonId]: 'COMPLETED' }))

    if (nextLessonInModule) {
      setActiveLessonId(nextLessonInModule.id)
      setActiveQuizId(null)
    } else if (moduleQuiz && !isModuleQuizPassed) {
      setActiveQuizId(moduleQuiz.id)
      setActiveLessonId(null)
    } else if (nextModule) {
      setUnlockedModuleIds((prev) => new Set([...prev, nextModule.id]))
      if (nextModule.lessons[0]) {
        setActiveLessonId(nextModule.lessons[0].id)
        setActiveQuizId(null)
      } else if (nextModule.assessments?.[0]) {
        setActiveQuizId(nextModule.assessments[0].id)
        setActiveLessonId(null)
      }
    } else if (postTest && !postTest.isPassed) {
      setActiveLessonId(null)
      setActiveQuizId(null)
      setPhase('POST_TEST')
    } else {
      setActiveLessonId(null)
      setActiveQuizId(null)
      setPhase('COMPLETED')
    }

    // Scroll player to top immediately
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      const mainEl = document.querySelector('.modern-player-main')
      if (mainEl) mainEl.scrollTop = 0
    }

    // 2. BACKGROUND PERSISTENCE: Save progress silently without blocking UI
    safeMarkLessonProgress(courseId, completedLessonId, 'COMPLETED', currentWatched).catch((err) => {
      console.error('Non-critical: safeMarkLessonProgress error in player client:', err)
    })
  }

  function handleModuleQuizPassed(quizId: string) {
    setPassedQuizzes((prev) => ({ ...prev, [quizId]: true }))

    // Determine what module this quiz belonged to
    const quizModIdx = modules.findIndex((m) => m.assessments?.some((a) => a.id === quizId))
    const modIdx = quizModIdx >= 0 ? quizModIdx : currentModIdx
    const nextMod = modules[modIdx + 1] || null

    if (nextMod) {
      setUnlockedModuleIds((prev) => new Set([...prev, nextMod.id]))
      if (nextMod.lessons && nextMod.lessons.length > 0) {
        setActiveLessonId(nextMod.lessons[0].id)
        setActiveQuizId(null)
      } else if (nextMod.assessments && nextMod.assessments.length > 0) {
        setActiveQuizId(nextMod.assessments[0].id)
        setActiveLessonId(null)
      } else {
        const futureMod = modules.slice(modIdx + 2).find((m) => (m.lessons && m.lessons.length > 0) || (m.assessments && m.assessments.length > 0))
        if (futureMod?.lessons?.[0]) {
          setUnlockedModuleIds((prev) => new Set([...prev, futureMod.id]))
          setActiveLessonId(futureMod.lessons[0].id)
          setActiveQuizId(null)
        } else if (postTest && !postTest.isPassed) {
          setActiveLessonId(null)
          setActiveQuizId(null)
          setPhase('POST_TEST')
        } else {
          setActiveLessonId(null)
          setActiveQuizId(null)
          setPhase('COMPLETED')
        }
      }
    } else if (postTest && !postTest.isPassed) {
      setActiveLessonId(null)
      setActiveQuizId(null)
      setPhase('POST_TEST')
    } else {
      setActiveLessonId(null)
      setActiveQuizId(null)
      setPhase('COMPLETED')
    }

    // Scroll player to top immediately
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      const mainEl = document.querySelector('.modern-player-main')
      if (mainEl) mainEl.scrollTop = 0
    }
  }

  const previewBanner = isPreviewMode ? (
    <div style={{
      background: 'linear-gradient(90deg, #0f172a, #1e3a8a)',
      color: '#ffffff',
      padding: '0.65rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      fontSize: '0.85rem',
      fontWeight: 600,
      boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      position: 'sticky',
      top: 0,
      zIndex: 500
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        <span style={{ fontSize: '1.2rem' }}>👁️</span>
        <span>
          <strong>Admin Preview Mode Active:</strong> All modules, lessons, and tests are unlocked for review.
        </span>
      </div>
      <Link
        href={`/admin/courses/${courseCode}`}
        style={{
          background: 'rgba(255,255,255,0.2)',
          color: '#ffffff',
          padding: '0.35rem 0.85rem',
          borderRadius: '6px',
          textDecoration: 'none',
          fontSize: '0.8rem',
          border: '1px solid rgba(255,255,255,0.4)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontWeight: 600
        }}
      >
        <span>← Back to Course Studio</span>
      </Link>
    </div>
  ) : null

  if (viewMode === 'OVERVIEW') {
    return (
      <>
        {previewBanner}
        <div className="subpage-shell" style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <Link href="/dashboard" className="subpage-back" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#475569', textDecoration: 'none', fontWeight: 600 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
            Dashboard
          </Link>
          <div style={{ display: 'flex', gap: '0.5rem', background: '#e2e8f0', padding: '0.25rem', borderRadius: '8px' }}>
            <button
              onClick={() => setViewMode('OVERVIEW')}
              style={{ padding: '0.4rem 1rem', borderRadius: '6px', border: 'none', background: '#ffffff', color: '#0f172a', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}
            >
              Course Overview
            </button>
            <button
              onClick={() => setViewMode('PLAYER')}
              style={{ padding: '0.4rem 1rem', borderRadius: '6px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}
            >
              Interactive Player
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '2rem' }}>
          <div>
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
                  {courseCode}
                </span>
                {courseCategory && (
                  <span style={{ background: '#f1f5f9', color: '#475569', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                    {courseCategory}
                  </span>
                )}
                {isMandatory && (
                  <span style={{ background: '#fef3c7', color: '#92400e', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
                    Mandatory
                  </span>
                )}
              </div>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, margin: '0 0 1rem' }}>
                {courseTitle}
              </h1>
              <p style={{ color: '#475569', fontSize: '1rem', lineHeight: 1.6, margin: 0 }}>
                {courseDescription}
              </p>
            </div>

            {/* Mandatory Compliance & Anti-Skip Notice Banner */}
            <div style={{
              background: 'linear-gradient(to right, #f0fdf4, #eff6ff)',
              border: '1px solid #86efac',
              borderRadius: '12px',
              padding: '1.25rem 1.5rem',
              marginBottom: '2rem',
              boxShadow: '0 2px 8px rgba(15, 81, 50, 0.04)',
              display: 'flex',
              gap: '1rem',
              alignItems: 'flex-start',
            }}>
              <div style={{
                background: '#0f5132',
                color: '#ffffff',
                borderRadius: '8px',
                width: '38px',
                height: '38px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.2rem',
                flexShrink: 0,
              }}>
                ⏱️
              </div>
              <div>
                <h4 style={{ margin: '0 0 0.35rem 0', fontSize: '0.98rem', fontWeight: 800, color: '#0f5132', letterSpacing: '0.2px' }}>
                  Mandatory Training Attendance & Engagement Notice
                </h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155', lineHeight: 1.55 }}>
                  In compliance with NAFDAC QMS regulatory standards, all modules enforce active attendance matching scheduled lesson durations (e.g., 10 minutes). 
                  <strong> Fast-forwarding, skipping, or scrubbing video playback controls will NOT unlock the completion button early.</strong> 
                  You must spend the complete scheduled time on each lesson before proceeding to the Next Lesson or Post-Test. 
                  <em> Your progress is automatically recorded every 15 seconds—if you pause or leave midway, you will resume from where you stopped.</em>
                </p>
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>What You'll Learn</h3>
              <ul style={{ margin: 0, padding: '0 0 0 1.2rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', color: '#334155', fontSize: '0.95rem' }}>
                {objectivesList.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>

            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>Curriculum & Structure</h3>
                <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>{modules.length} Modules • {flatLessons.length} Lessons</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {modules.map((mod, idx) => {
                  const isModUnlocked = unlockedModuleIds.has(mod.id) || !mod.isLocked
                  const quiz = mod.assessments?.find((a) => a.stage === 'MODULE_QUIZ')
                  const isQuizDone = quiz ? (passedQuizzes[quiz.id] ?? quiz.isPassed) : true

                  return (
                    <div key={mod.id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                      <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                          Module {idx + 1}: {mod.title}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: isModUnlocked ? '#059669' : '#64748b', fontWeight: 600 }}>
                          {isModUnlocked ? `${mod.lessons.length} lessons` : '🔒 Locked'}
                        </span>
                      </div>
                      <div style={{ padding: '0.5rem 1rem' }}>
                        {mod.lessons.map((les) => {
                          const isDone = (localStatuses[les.id] ?? les.progressStatus) === 'COMPLETED'
                          return (
                            <div key={les.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.4rem 0', fontSize: '0.85rem', color: '#475569' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span>{isDone ? '✓' : '•'}</span> {les.title}
                              </span>
                              <span>{les.durationMinutes ? `${les.durationMinutes} min` : 'Video'}</span>
                            </div>
                          )
                        })}
                        {quiz && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.4rem 0', fontSize: '0.85rem', color: isQuizDone ? '#059669' : '#0369a1', fontWeight: 600 }}>
                            <span>📝 Module Quiz: {quiz.title || `Module ${idx + 1} Quiz`}</span>
                            <span>{isQuizDone ? '✓ Passed' : 'Quiz'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div>
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.5rem', position: 'sticky', top: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 1rem' }}>Your Progress</h3>
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
                  <span>{progress.percent}% Complete</span>
                  <span>{progress.label}</span>
                </div>
                <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${progress.percent}%`, background: '#2563eb', borderRadius: '4px' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: '#475569', borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Duration</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{formattedTotalDuration}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Pre-Test</span>
                  <span style={{ fontWeight: 600, color: preTest ? (preTest.isCompleted ? '#059669' : '#0f172a') : '#64748b' }}>
                    {preTest ? (preTest.isCompleted ? '✓ Completed' : 'Required') : 'None'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Post-Test</span>
                  <span style={{ fontWeight: 600, color: progress.percent < 100 ? '#b45309' : (postTest?.isPassed ? '#059669' : '#0f172a') }}>
                    {postTest ? (
                      progress.percent < 100 
                        ? '🔒 Locked (Complete lessons)' 
                        : (postTest.isPassed ? `✓ Passed (${postTest.bestScore ?? 100}%)` : 'Ready to Take')
                    ) : 'None'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setViewMode('PLAYER')}
                style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem', fontWeight: 800, borderRadius: '8px', background: '#0f5132', border: 'none', color: '#ffffff', cursor: 'pointer', textAlign: 'center', marginBottom: '0.75rem', boxShadow: '0 2px 6px rgba(15,81,50,0.2)' }}
              >
                {progress.percent > 0 ? 'Resume Training →' : 'Start Course Now ▶'}
              </button>

              <button
                onClick={handleResetProgress}
                disabled={isResetting}
                style={{ width: '100%', padding: '0.6rem', fontSize: '0.82rem', fontWeight: 600, borderRadius: '8px', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#64748b', cursor: isResetting ? 'not-allowed' : 'pointer', textAlign: 'center' }}
              >
                {isResetting ? 'Resetting…' : '🔄 Reset Progress & Retake Course'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
  }

  if (phase === 'PRE_TEST') {
    if (preTest) {
      return (
        <div className="modern-player-layout phase-gate-layout">
          <main className="modern-player-main">
            <div className="modern-player-controls">
              <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>{courseTitle}</span>
              <div className="control-actions">
                <Link href="/dashboard" className="button-exit">Exit course</Link>
              </div>
            </div>
            <AssessmentPanel
              key={preTest.id}
              courseId={courseId}
              test={preTest}
              label="Pre-Test"
              continueLabel="Start Training Content →"
              onComplete={() => {
                setPhase('TRAINING')
                setViewMode('PLAYER')
                const firstLesson = flatLessons.find((l) => !l.isLocked) ?? flatLessons[0]
                if (firstLesson) {
                  setActiveLessonId(firstLesson.id)
                  setActiveQuizId(null)
                }
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                  const mainEl = document.querySelector('.modern-player-main')
                  if (mainEl) mainEl.scrollTop = 0
                }
              }}
            />
          </main>
        </div>
      )
    } else {
      // If no preTest configured, proceed to training directly
      return (
        <div className="modern-player-layout phase-gate-layout">
          <main className="modern-player-main">
            <div className="phase-gate-panel">
              <h2 className="phase-gate-title">Ready to Begin</h2>
              <p className="phase-gate-subtitle">Welcome to {courseTitle}</p>
              <button
                type="button"
                className="button-complete-continue"
                onClick={() => {
                  setPhase('TRAINING')
                  setViewMode('PLAYER')
                  const firstLesson = flatLessons.find((l) => !l.isLocked) ?? flatLessons[0]
                  if (firstLesson) {
                    setActiveLessonId(firstLesson.id)
                    setActiveQuizId(null)
                  }
                  if (typeof window !== 'undefined') {
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                    const mainEl = document.querySelector('.modern-player-main')
                    if (mainEl) mainEl.scrollTop = 0
                  }
                }}
              >
                Start Training Content →
              </button>
            </div>
          </main>
        </div>
      )
    }
  }

  if (phase === 'POST_TEST') {
    if (postTest) {
      return (
        <div className="modern-player-layout phase-gate-layout">
          <main className="modern-player-main">
            <div className="modern-player-controls">
              <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>{courseTitle}</span>
              <div className="control-actions">
                <button
                  type="button"
                  onClick={() => setViewMode('OVERVIEW')}
                  className="button-exit"
                  style={{ background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1' }}
                >
                  📋 Overview
                </button>
                <Link href="/dashboard" className="button-exit">Exit course</Link>
              </div>
            </div>
            <AssessmentPanel
              key={postTest.id}
              courseId={courseId}
              test={postTest}
              label="Final Post-Test"
              continueLabel="View Certificate 🎓"
              onComplete={(res: any) => {
                if (res.passed) {
                  if (res.certificate) {
                    setLocalCertificate(res.certificate)
                  }
                  setPhase('COMPLETED')
                  if (typeof window !== 'undefined') {
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                    const mainEl = document.querySelector('.modern-player-main')
                    if (mainEl) mainEl.scrollTop = 0
                  }
                  setTimeout(() => {
                    try { router.refresh() } catch {}
                  }, 600)
                }
              }}
            />
          </main>
        </div>
      )
    } else {
      return (
        <div className="modern-player-layout phase-gate-layout">
          <main className="modern-player-main">
            <div className="modern-player-controls">
              <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>{courseTitle}</span>
              <div className="control-actions">
                <button
                  type="button"
                  onClick={() => setViewMode('OVERVIEW')}
                  className="button-exit"
                  style={{ background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1' }}
                >
                  📋 Overview
                </button>
                <Link href="/dashboard" className="button-exit">Return to Dashboard</Link>
              </div>
            </div>
            <div className="phase-gate-panel completion-panel">
              <div className="completion-icon">🎓</div>
              <h2 className="phase-gate-title">Training Complete!</h2>
              <p className="phase-gate-subtitle">You have completed all curriculum modules for <strong>{courseTitle}</strong>.</p>
              <button
                type="button"
                className="button-complete-continue"
                onClick={() => {
                  setPhase('COMPLETED')
                  try { router.refresh() } catch {}
                }}
              >
                Proceed to Certificate 🎓
              </button>
            </div>
          </main>
        </div>
      )
    }
  }

  if (phase === 'COMPLETED') {
    const activeCert = localCertificate || certificate
    return (
      <div className="modern-player-layout phase-gate-layout">
        <main className="modern-player-main">
          <div className="modern-player-controls">
            <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>{courseTitle}</span>
            <div className="control-actions">
              <Link href="/dashboard" className="button-exit">Return to Dashboard</Link>
            </div>
          </div>
          <div className="phase-gate-panel completion-panel">
            <div className="completion-icon">🎓</div>
            <h2 className="phase-gate-title">Course Completed!</h2>
            <p className="phase-gate-subtitle">Congratulations on completing <strong>{courseTitle}</strong></p>
            {activeCert ? (
              <div className="certificate-info">
                <p>Certificate Number: <strong>{activeCert.certificateNumber}</strong></p>
                <p>Date Issued: {new Date(activeCert.issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                  <a
                    href={`/verify/${activeCert.verificationToken}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button-complete-continue"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    📄 Download Official Certificate (PDF) 🎓
                  </a>
                  <Link href="/certificates" className="button-exit" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
                    View All Certificates
                  </Link>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: '1.25rem' }}>
                <Link href="/certificates" className="button-complete-continue" style={{ textDecoration: 'none' }}>
                  Go to My Certificates 🎓
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    )
  }

  let frameUrl = null
  if (activeLesson) {
    let rawUrl = activeLesson.lessonType === 'VIDEO'
      ? activeLesson.streamEmbedUrl || activeLesson.streamVideoUrl
      : activeLesson.slideDeckUrl

    if (rawUrl) {
      if (activeLesson.lessonType === 'SLIDE_DECK' && rawUrl.includes('firebasestorage')) {
        rawUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(rawUrl)}`
      }
      frameUrl = extractFrameUrl(rawUrl)
    }
  }

  const lessonStatus = activeLesson ? (localStatuses[activeLesson.id] ?? activeLesson.progressStatus) : 'NOT_STARTED'
  const isAlreadyComplete = lessonStatus === 'COMPLETED'
  const totalVideoDurationSecs = (activeLesson?.lessonType === 'VIDEO' && detectedVideoDuration && detectedVideoDuration > 0)
    ? detectedVideoDuration
    : (activeLesson?.durationMinutes ?? 1) * 60
  const requiredDuration = totalVideoDurationSecs

  const formatSeconds = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  let nextButtonLabel = 'Complete & Continue'
  if (nextLessonInModule) {
    nextButtonLabel = 'Complete & Next Lesson →'
  } else if (moduleQuiz && !isModuleQuizPassed) {
    nextButtonLabel = `Take Module ${currentModIdx + 1} Quiz →`
  } else if (nextModule) {
    nextButtonLabel = `Proceed to Module ${currentModIdx + 2}: ${cleanModuleTitle(nextModule.title)} →`
  } else if (postTest && !postTest.isPassed) {
    nextButtonLabel = 'Proceed to Final Post-Test →'
  } else {
    nextButtonLabel = 'Finish Course 🎓'
  }

  return (
    <>
      {previewBanner}
      <div className={`modern-player-layout ${!isSidebarOpen ? 'sidebar-closed' : ''}`}>
        <aside className="modern-player-sidebar">
          <div className="modern-sidebar-header">
            <div className="modern-sidebar-topline">
              <h2>{courseTitle}</h2>
            </div>
            <div className="modern-progress-container">
              <span className="modern-progress-text">{progress.percent}% COMPLETE</span>
              <div className="modern-progress-track">
                <div className="modern-progress-fill" style={{ width: `${progress.percent}%` }} />
              </div>
            </div>
          </div>

          <nav className="modern-sidebar-nav">
            {modules.map((module, modIdx) => {
              const isModUnlocked = isPreviewMode || unlockedModuleIds.has(module.id) || !module.isLocked
              const isModuleActive = activeModule?.id === module.id
              const quiz = module.assessments?.find((a) => a.stage === 'MODULE_QUIZ')
              const isQuizPassed = quiz ? (passedQuizzes[quiz.id] ?? quiz.isPassed) : true
              const allLessonsDoneInMod = module.lessons.every((l) => (localStatuses[l.id] ?? l.progressStatus) === 'COMPLETED')

              return (
                <div key={module.id} className="modern-nav-group">
                  <div
                    className="modern-nav-group-title"
                    data-active={isModuleActive}
                    onClick={() => {
                      if ((isPreviewMode || isModUnlocked) && module.lessons.length > 0) {
                        openLesson(module.lessons[0], module.id)
                      }
                    }}
                    style={{ cursor: (isPreviewMode || isModUnlocked) ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    title={(isPreviewMode || isModUnlocked) ? `Click to open Module ${modIdx + 1}` : 'Module Locked'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>
                      <span>Module {modIdx + 1}: {cleanModuleTitle(module.title)}</span>
                    </div>
                    {isPreviewMode && (
                      <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: isModuleActive ? '#2563eb' : '#e2e8f0', color: isModuleActive ? '#ffffff' : '#475569', fontWeight: 600 }}>
                        Preview
                      </span>
                    )}
                  </div>
                  
                  {isModuleActive && (
                    <div className="modern-nav-lessons">
                      {module.lessons.map((lesson) => {
                        const lStatus = localStatuses[lesson.id] ?? lesson.progressStatus
                        const isLessonActive = !activeQuizId && lesson.id === activeLesson?.id
                        const isDone = lStatus === 'COMPLETED'
                        
                        const lessonIdx = flatLessons.findIndex((l) => l.id === lesson.id)
                        const prevLesson = lessonIdx > 0 ? flatLessons[lessonIdx - 1] : null
                        const prevDone = !prevLesson || (localStatuses[prevLesson.id] ?? prevLesson.progressStatus) === 'COMPLETED'
                        const isAccessible = isPreviewMode || isDone || (prevDone && isModUnlocked)

                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => isAccessible && openLesson(lesson, module.id)}
                            className="modern-nav-lesson-item"
                            data-active={isLessonActive}
                            disabled={!isAccessible}
                          >
                            <div className="lesson-status-icon">
                              {isDone ? (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--brand-blue-500)" stroke="none"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                              ) : isAccessible ? (
                                <div className="lesson-circle-empty" />
                              ) : (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                              )}
                            </div>
                            <span>{lesson.title}</span>
                          </button>
                        )
                      })}

                      {quiz && (
                        <button
                          type="button"
                          onClick={() => (isPreviewMode || isQuizPassed || (allLessonsDoneInMod && isModUnlocked)) && openQuiz(quiz.id)}
                          className="modern-nav-lesson-item"
                          data-active={activeQuizId === quiz.id}
                          disabled={!isPreviewMode && !isQuizPassed && (!allLessonsDoneInMod || !isModUnlocked)}
                          style={{ borderTop: '1px dashed #e2e8f0', background: activeQuizId === quiz.id ? '#eff6ff' : '#f8fafc' }}
                        >
                          <div className="lesson-status-icon">
                            {isQuizPassed ? (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--brand-green-600, #059669)" stroke="none"><circle cx="12" cy="12" r="10" /><path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            ) : (allLessonsDoneInMod && isModUnlocked) ? (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
                            ) : (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                            )}
                          </div>
                          <span style={{ fontWeight: 600, color: isQuizPassed ? '#059669' : '#0f172a' }}>
                            📝 {quiz.title || `Module ${modIdx + 1} Quiz`}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>
      </aside>

      <main className="modern-player-main">
        <div className="modern-player-controls">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: 1, marginRight: '1rem' }}>
            <button
              className="icon-btn"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              aria-label="Toggle curriculum sidebar"
              title={isSidebarOpen ? 'Hide curriculum sidebar' : 'Show curriculum sidebar'}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>

            <div style={{ width: '1px', height: '22px', backgroundColor: '#e2e8f0', flexShrink: 0 }} />

            {activeLesson ? (
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', fontWeight: 700 }}>
                    Module {currentModIdx + 1} • Lesson {Math.max(currentLessonIdxInMod + 1, 1)} of {currentModule.lessons.length}
                  </span>
                  <span style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: '9999px',
                    backgroundColor: activeLesson.lessonType === 'SLIDE_DECK' ? '#e0f2fe' : activeLesson.lessonType === 'VIDEO' ? '#fef3c7' : '#f1f5f9',
                    color: activeLesson.lessonType === 'SLIDE_DECK' ? '#0369a1' : activeLesson.lessonType === 'VIDEO' ? '#b45309' : '#475569',
                  }}>
                    {activeLesson.lessonType === 'SLIDE_DECK' ? 'Interactive Presentation' : activeLesson.lessonType === 'VIDEO' ? 'Video Lecture' : 'Document Lesson'}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                  title={activeLesson.title}
                >
                  {activeLesson.title}
                </span>
              </div>
            ) : (
              <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {courseTitle}
              </span>
            )}
          </div>

          <div className="control-actions">
            {activeLesson && (
              <button
                type="button"
                onClick={() => {
                  setPlayerTab((prev) => (prev === 'DISCUSSION' ? 'CONTENT' : 'DISCUSSION'))
                  const elem = document.getElementById('lesson-player-tabs-container')
                  elem?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                className="button-exit"
                style={{
                  background: playerTab === 'DISCUSSION' ? '#0f5132' : '#f0fdf4',
                  color: playerTab === 'DISCUSSION' ? '#ffffff' : '#166534',
                  border: '1px solid #bbf7d0',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="View & Post Comments on this Lesson"
              >
                <span>💬 Discussion</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('OVERVIEW')}
              className="button-exit"
              style={{ background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1' }}
            >
              📋 Overview
            </button>
            <Link href="/dashboard" className="button-exit">
              Exit course
            </Link>
          </div>
        </div>

        {activeQuizId && activeQuiz ? (
          <div style={{ padding: '2rem 1.5rem' }}>
            <AssessmentPanel
              key={activeQuiz.id}
              courseId={courseId}
              test={activeQuiz}
              label={`Module ${currentModIdx + 1} Quiz`}
              continueLabel={nextModule ? `Proceed to Module ${currentModIdx + 2}: ${cleanModuleTitle(nextModule.title)} →` : (postTest ? 'Proceed to Final Post-Test →' : 'Finish Course 🎓')}
              onComplete={() => handleModuleQuizPassed(activeQuiz.id)}
            />
          </div>
        ) : activeLesson ? (
          <>
            {activeLesson.lessonType !== 'SLIDE_DECK' ? (
              <div className="modern-hero-banner" style={{ backgroundImage: 'linear-gradient(135deg, #0d83c2 0%, #064e3b 100%)', height: '140px' }}>
                <div className="hero-overlay" style={{ padding: '1.25rem' }}>
                  <span className="hero-lesson-meta">Module {currentModIdx + 1} • Lesson {Math.max(currentLessonIdxInMod + 1, 1)} of {currentModule.lessons.length}</span>
                  <h1 style={{ fontSize: '1.35rem', margin: '0.35rem 0 0' }}>{cleanModuleTitle(activeLesson.moduleTitle)}: {activeLesson.title}</h1>
                  {(activeLesson.lessonType === 'VIDEO' || activeLesson.lessonType === 'READING' || activeLesson.lessonType === 'DOCUMENT') && !isAlreadyComplete && (
                    <div className="anti-skip-indicator" style={{ display: 'inline-flex', marginTop: '0.5rem', background: 'rgba(0,0,0,0.3)', padding: '3px 10px', borderRadius: '12px', fontSize: '0.75rem' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      <span style={{ marginLeft: '4px' }}>{formatSeconds(watchedSeconds)} / {formatSeconds(requiredDuration)}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {activeLesson.lessonType !== 'SLIDE_DECK' && !isAlreadyComplete && (
              <div style={{
                background: isPreviewMode ? '#eff6ff' : '#f8fafc',
                border: isPreviewMode ? '1px solid #bfdbfe' : '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '0.65rem 1rem',
                margin: '0.5rem 1.5rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                fontSize: '0.82rem',
                color: isPreviewMode ? '#1e40af' : '#334155',
                lineHeight: 1.45,
              }}>
                <span style={{ fontSize: '1.1rem' }}>{isPreviewMode ? '👁️' : '⏱️'}</span>
                <span>
                  {isPreviewMode ? (
                    <><strong>Admin Preview Mode:</strong> Playback timers and progression restrictions are bypassed for administrative QA review.</>
                  ) : (
                    <><strong>Active Engagement Policy:</strong> {activeLesson.lessonType === 'VIDEO'
                      ? 'You must watch the full video to the end before the continue button unlocks. Skipping or fast-forwarding ahead is locked for trainees.'
                      : `You must spend the scheduled time (${activeLesson.durationMinutes ?? 10} minutes) on this lesson before the continue button unlocks.`
                    } Your progress auto-saves every 15 seconds.</>
                  )}
                </span>
              </div>
            )}

            <div className={activeLesson.lessonType === 'SLIDE_DECK' ? 'modern-lesson-content-full' : 'modern-lesson-content'}>
              {activeLesson.lessonType === 'SMART_DECK' ? (
                <SmartDeckPlayer slidesRawJson={activeLesson.contentBody || '[]'} onComplete={completeLesson} />
              ) : (
                <>
                  <div className="lesson-body-content">
                    {activeLesson.lessonType === 'VIDEO' && (
                      <AntiSkipVideoPlayer
                        videoUrl={frameUrl || activeLesson.streamEmbedUrl || activeLesson.streamVideoUrl || ''}
                        title={activeLesson.title}
                        durationMinutes={activeLesson.durationMinutes}
                        initialWatchedSeconds={activeLesson.watchSeconds ?? 0}
                        lessonId={activeLesson.id}
                        isAlreadyComplete={isAlreadyComplete}
                        isPreviewMode={isPreviewMode}
                        onProgress={handleVideoProgress}
                        onComplete={handleVideoComplete}
                        onDurationDetected={(dur) => setDetectedVideoDuration(dur)}
                      />
                    )}

                    {activeLesson.lessonType === 'SLIDE_DECK' && (() => {
                      let parsedSections = null
                      try {
                        if (activeLesson.contentBody && activeLesson.contentBody.startsWith('[')) {
                          parsedSections = JSON.parse(activeLesson.contentBody)
                        }
                      } catch { }

                      if (parsedSections && Array.isArray(parsedSections) && parsedSections.length > 0) {
                        return (
                          <SectionViewerClient 
                            sections={parsedSections} 
                            courseTitle={activeLesson.title} 
                            onSectionChange={(idx) => {
                              if (idx >= parsedSections.length - 1) {
                                setCanComplete(true)
                              }
                            }}
                            onStartQuiz={() => {
                              if (moduleQuiz && !isModuleQuizPassed) {
                                openQuiz(moduleQuiz.id)
                              } else {
                                completeLesson()
                              }
                            }}
                            quizButtonLabel={
                              moduleQuiz && !isModuleQuizPassed
                                ? (modules.length === 1 ? 'Take Course Assessment →' : `Take Module ${currentModIdx + 1} Quiz →`)
                                : nextButtonLabel
                            }
                            isQuizPassed={Boolean(isModuleQuizPassed)}
                          />
                        )
                      }

                      if (activeLesson.contentBody && !activeLesson.contentBody.startsWith('[')) {
                        const isIframeSnippet = activeLesson.contentBody.trim().startsWith('<iframe')
                        const iframeMatch = isIframeSnippet ? activeLesson.contentBody.match(/src=["']([^"']+)["']/i) : null
                        if (iframeMatch && iframeMatch[1]) {
                          return (
                            <PptxViewerClient
                              slideDeckUrl={iframeMatch[1]}
                              title={activeLesson.title}
                            />
                          )
                        }

                        return (
                          <div
                            className="modern-presentation-view-wrapper"
                            style={{
                              width: '100%',
                              maxWidth: isPresentationExpanded ? '100%' : '1160px',
                              margin: '0 auto',
                              padding: isPresentationExpanded ? '0.75rem' : '1.5rem 1.5rem 3rem',
                              boxSizing: 'border-box',
                            }}
                          >
                            <div
                              className="presentation-frame-card"
                              style={{
                                width: '100%',
                                background: '#ffffff',
                                borderRadius: '16px',
                                border: '1px solid #cbd5e1',
                                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)',
                                overflow: 'hidden',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'all 0.25s ease',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '0.65rem 1.25rem',
                                  background: '#f8fafc',
                                  borderBottom: '1px solid #e2e8f0',
                                  flexWrap: 'wrap',
                                  gap: '0.5rem',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#1e293b', fontSize: '0.82rem', fontWeight: 600 }}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                                    Presentation Slides
                                  </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextExpanded = !isPresentationExpanded
                                      setIsPresentationExpanded(nextExpanded)
                                      if (nextExpanded) {
                                        setIsSidebarOpen(false)
                                      }
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.35rem',
                                      padding: '0.35rem 0.75rem',
                                      fontSize: '0.78rem',
                                      fontWeight: 600,
                                      background: '#ffffff',
                                      color: '#475569',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {isPresentationExpanded ? '↙ Normal View' : '⛶ Full Window'}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const blob = new Blob([getIframeSrcDoc(activeLesson.contentBody || '')], { type: 'text/html;charset=utf-8' })
                                      const url = URL.createObjectURL(blob)
                                      window.open(url, '_blank')
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.35rem',
                                      padding: '0.35rem 0.75rem',
                                      fontSize: '0.78rem',
                                      fontWeight: 600,
                                      background: '#ffffff',
                                      color: '#0284c7',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <span>Open Standalone ↗</span>
                                  </button>
                                </div>
                              </div>

                              <iframe
                                srcDoc={getIframeSrcDoc(activeLesson.contentBody)}
                                title={activeLesson.title}
                                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                                scrolling="yes"
                                style={{
                                  width: '100%',
                                  height: isPresentationExpanded ? 'calc(100vh - 140px)' : '780px',
                                  border: 'none',
                                  display: 'block',
                                  backgroundColor: '#ffffff',
                                }}
                              />
                            </div>

                            <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                              <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: '#475569', fontWeight: 600 }}>
                                Interactive Web Presentation Complete
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  if (moduleQuiz && !isModuleQuizPassed) {
                                    openQuiz(moduleQuiz.id)
                                  } else {
                                    completeLesson()
                                  }
                                }}
                                className="button-primary"
                                style={{ padding: '0.8rem 2.25rem', fontSize: '0.95rem', fontWeight: 700, borderRadius: '8px', cursor: 'pointer' }}
                              >
                                {moduleQuiz && !isModuleQuizPassed
                                  ? (modules.length === 1 ? 'Take Course Assessment →' : `Take Module ${currentModIdx + 1} Quiz →`)
                                  : nextButtonLabel}
                              </button>
                            </div>
                          </div>
                        )
                      }

                      if (activeLesson.slideDeckUrl) {
                        return (
                          <PptxViewerClient
                            slideDeckUrl={activeLesson.slideDeckUrl}
                            title={activeLesson.title}
                          />
                        )
                      }

                      return null
                    })()}

                    {(activeLesson.lessonType === 'READING' || activeLesson.lessonType === 'DOCUMENT') && (() => {
                      const pdfUrl =
                        (activeLesson.resourceUrl && /\.pdf(\?|$|#)/i.test(activeLesson.resourceUrl) ? activeLesson.resourceUrl : null) ||
                        (activeLesson.contentBody && /\.pdf(\?|$|#)/i.test(activeLesson.contentBody) ? activeLesson.contentBody : null) ||
                        (activeLesson.resourceUrl && /drive\.google\.com|docs\.google\.com/i.test(activeLesson.resourceUrl) ? activeLesson.resourceUrl : null) ||
                        (activeLesson.resourceUrl && /embed|viewer/i.test(activeLesson.resourceUrl) ? activeLesson.resourceUrl : null)

                      if (pdfUrl) {
                        // Google Drive links: convert /file/d/ID/view to embeddable preview
                        let embedSrc = pdfUrl
                        const driveMatch = pdfUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/i)
                        if (driveMatch) {
                          embedSrc = `https://drive.google.com/file/d/${driveMatch[1]}/preview`
                        }
                        // For raw PDF URLs, use Google Docs viewer to embed them
                        else if (/\.pdf(\?|$|#)/i.test(pdfUrl) && !/viewer|embed/i.test(pdfUrl)) {
                          embedSrc = `https://docs.google.com/gview?url=${encodeURIComponent(pdfUrl)}&embedded=true`
                        }

                        return (
                          <div className="pdf-embed-container" ref={readingRef} onScroll={handleReadingScroll}>
                            <iframe
                              src={embedSrc}
                              title={activeLesson.title}
                              className="pdf-embed-iframe"
                              allowFullScreen
                              loading="lazy"
                            />
                            {activeLesson.contentBody && !/\.pdf(\?|$|#)/i.test(activeLesson.contentBody) && (
                              <div className="pdf-description">
                                {readingParagraphs(activeLesson.contentBody, null).map((paragraph) => (
                                  <p key={paragraph}>{paragraph}</p>
                                ))}
                              </div>
                            )}
                            {!isAlreadyComplete && (
                              <div className="scroll-progress-bar" style={{ marginTop: '0.75rem' }}>
                                <div className="scroll-progress-fill" style={{ width: `${scrollPercent}%` }} />
                                <span>{scrollPercent < 95 ? `Scroll to continue (${scrollPercent}%)` : '✓ Ready to continue'}</span>
                              </div>
                            )}
                          </div>
                        )
                      }

                      return (
                        <div className="modern-reading-text reading-scroll-track" ref={readingRef} onScroll={handleReadingScroll}>
                          {readingParagraphs(activeLesson.contentBody, activeLesson.description).map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                          ))}
                          {activeLesson.resourceUrl && (
                            <div className="embedded-resource-frame">
                              <iframe
                                src={activeLesson.resourceUrl}
                                title={activeLesson.title}
                                className="pdf-embed-iframe"
                                allowFullScreen
                                loading="lazy"
                              />
                            </div>
                          )}
                          {!isAlreadyComplete && (
                            <div className="scroll-progress-bar">
                              <div className="scroll-progress-fill" style={{ width: `${scrollPercent}%` }} />
                              <span>{scrollPercent < 95 ? `Scroll to continue (${scrollPercent}%)` : '✓ Ready to continue'}</span>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>

                  {/* High-Visibility Tab Bar directly below viewer */}
                  <div id="lesson-player-tabs-container" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    borderBottom: '2px solid #e2e8f0',
                    marginTop: '1.5rem',
                    marginBottom: '1.25rem',
                    paddingBottom: '0.25rem',
                    flexWrap: 'wrap',
                  }}>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setPlayerTab('CONTENT')}
                        style={{
                          padding: '0.65rem 1.15rem',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          borderRadius: '8px 8px 0 0',
                          border: 'none',
                          borderBottom: playerTab === 'CONTENT' ? '3px solid #0f5132' : '3px solid transparent',
                          background: playerTab === 'CONTENT' ? '#f0fdf4' : 'transparent',
                          color: playerTab === 'CONTENT' ? '#0f5132' : '#64748b',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <span>📖 Lesson Material & Completion</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPlayerTab('DISCUSSION')}
                        style={{
                          padding: '0.65rem 1.15rem',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          borderRadius: '8px 8px 0 0',
                          border: 'none',
                          borderBottom: playerTab === 'DISCUSSION' ? '3px solid #0f5132' : '3px solid transparent',
                          background: playerTab === 'DISCUSSION' ? '#f0fdf4' : 'transparent',
                          color: playerTab === 'DISCUSSION' ? '#0f5132' : '#64748b',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <span>💬 Discussion & Q&A</span>
                        <span style={{
                          fontSize: '0.72rem',
                          background: playerTab === 'DISCUSSION' ? '#0f5132' : '#e2e8f0',
                          color: playerTab === 'DISCUSSION' ? '#ffffff' : '#334155',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          fontWeight: 800,
                        }}>
                          Live
                        </span>
                      </button>
                    </div>

                    {playerTab === 'CONTENT' ? (
                      <button
                        type="button"
                        onClick={() => setPlayerTab('DISCUSSION')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          background: '#f0fdf4',
                          color: '#166534',
                          border: '1px solid #bbf7d0',
                          padding: '0.4rem 0.85rem',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span>💬 View & Add Comments →</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPlayerTab('CONTENT')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          background: '#f8fafc',
                          color: '#334155',
                          border: '1px solid #cbd5e1',
                          padding: '0.4rem 0.85rem',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <span>📖 Back to Lesson Material</span>
                      </button>
                    )}
                  </div>

                  {playerTab === 'DISCUSSION' ? (
                    <div style={{ marginTop: '0.5rem', marginBottom: '2rem' }}>
                      <LessonCommentsClient
                        courseId={courseId}
                        lessonId={activeLesson.id}
                        lessonTitle={activeLesson.title}
                        currentUser={currentUser}
                      />
                    </div>
                  ) : (
                    <>
                      {(activeLesson.lessonType !== 'SLIDE_DECK' || canComplete || isAlreadyComplete) && (
                        <div className="modern-lesson-actions">
                          <button
                            type="button"
                            className="button-complete-continue"
                            disabled={isPending || (!isPreviewMode && !canComplete && !isAlreadyComplete)}
                            onClick={() => completeLesson()}
                          >
                            {isPending ? 'Saving...' : (!isPreviewMode && !canComplete && !isAlreadyComplete)
                              ? (activeLesson.lessonType === 'VIDEO'
                                  ? `Watch to continue (${Math.min(100, Math.round((watchedSeconds / requiredDuration) * 100))}%)`
                                  : (activeLesson.lessonType === 'READING' || activeLesson.lessonType === 'DOCUMENT'
                                      ? (scrollPercent < 85 && watchedSeconds >= requiredDuration * 0.95
                                          ? 'Scroll to end of document to continue'
                                          : `Read to continue (${Math.min(100, Math.round((watchedSeconds / requiredDuration) * 100))}%)`)
                                      : 'Complete the content to continue'))
                              : nextButtonLabel}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {/* Lesson Discussion & Comments Section */}
              {playerTab === 'CONTENT' && (
                <LessonCommentsClient
                  courseId={courseId}
                  lessonId={activeLesson.id}
                  lessonTitle={activeLesson.title}
                  currentUser={currentUser}
                />
              )}
            </div>
          </>
        ) : (
          <div className="player-empty" style={{ padding: '3rem', textAlign: 'center' }}>
            <h3>No section selected</h3>
            <button onClick={() => setViewMode('OVERVIEW')} className="button-primary" style={{ marginTop: '1rem' }}>
              Return to Course Overview
            </button>
          </div>
        )}

        {/* Optional Floating Voiceover / Background Audio Player */}
        {activeLesson?.resourceUrl && (/\.(mp3|wav|m4a|ogg|aac)($|\?)/i.test(activeLesson.resourceUrl) || activeLesson.lessonType === 'SLIDE_DECK') && (
          <FloatingAudioPlayer src={activeLesson.resourceUrl} title={activeLesson.title} />
        )}
      </main>
    </div>
    </>
  )
}
