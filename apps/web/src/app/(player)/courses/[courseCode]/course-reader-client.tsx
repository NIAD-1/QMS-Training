'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import { markLessonProgressAction, submitAssessmentAction, updateWatchProgressAction } from '@/modules/learning/actions'
import type { CourseModuleView, CourseTrainingPhase, LessonView, LessonProgressState, PrePostTestView, Certificate } from '@/modules/courses/types'
import { SmartDeckPlayer } from './smart-deck-player'
import { PptxViewerClient } from './pptx-viewer-client'
import { SectionViewerClient } from './section-viewer-client'

type ReaderModule = Pick<CourseModuleView, 'id' | 'title' | 'sortOrder' | 'progressPercent' | 'progressLabel' | 'isLocked'> & {
  lessons: LessonView[]
}

type Props = {
  courseId: string
  courseCode: string
  courseTitle: string
  courseDescription: string
  courseCategory: string | null
  courseObjectives: string[]
  isMandatory: boolean
  defaultDeadlineDays: number | null
  modules: ReaderModule[]
  progress: { percent: number; label: string }
  currentPhase: CourseTrainingPhase
  preTest: PrePostTestView | null
  postTest: PrePostTestView | null
  certificate: Certificate | null
}

type FlatLesson = LessonView & {
  moduleTitle: string
  moduleSortOrder: number
  isLocked: boolean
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

// ── Assessment Panel (used for both pre-test and post-test) ──
function AssessmentPanel({ courseId, test, label, onComplete }: {
  courseId: string
  test: PrePostTestView
  label: string
  onComplete: () => void
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<{ passed: boolean; score: number } | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    startTransition(async () => {
      const res = await submitAssessmentAction(courseId, test.id, answers)
      if (res.success) {
        setResult({ passed: res.passed, score: res.score })
      }
    })
  }

  return (
    <div className="phase-gate-panel">
      <div className="phase-gate-icon">
        {label === 'Pre-Test' ? (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--brand-blue-500)" strokeWidth="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
        ) : (
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--brand-green-600)" strokeWidth="1.5"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        )}
      </div>
      <h2 className="phase-gate-title">{label} Assessment</h2>
      <p className="phase-gate-subtitle">{test.title}</p>

      {result ? (
        <div className="assessment-result">
          <div className={`result-badge ${result.passed ? 'passed' : 'failed'}`}>
            <span className="result-score">{result.score}%</span>
            <span className="result-label">{result.passed ? 'Passed!' : 'Not Passed'}</span>
          </div>
          {label === 'Pre-Test' ? (
            <p className="result-message">Thank you for completing the pre-test. You may now proceed to the training content.</p>
          ) : result.passed ? (
            <p className="result-message">Congratulations! You have passed the post-test and earned your certificate.</p>
          ) : (
            <p className="result-message">You need {test.passScore}% to pass. Please review the material and try again.</p>
          )}
          <button className="button-complete-continue" onClick={onComplete}>
            {label === 'Pre-Test' || result.passed ? 'Continue' : 'Try Again'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="assessment-form">
          {test.instructions && <p className="assessment-instructions">{test.instructions}</p>}
          <div className="assessment-meta-bar">
            <span>{(test.questions || []).length} question{(test.questions || []).length !== 1 ? 's' : ''}</span>
            {label === 'Post-Test' && <span>Pass score: {test.passScore}%</span>}
            {test.maxAttempts && <span>Max attempts: {test.maxAttempts}</span>}
          </div>

          {(test.questions || []).map((q, i) => (
            <div key={q.id || i} className="assessment-question-card">
              <p className="question-text"><span className="q-num">{i + 1}.</span> {q.questionText}</p>
              <div className="question-options">
                {(Array.isArray(q.answerOptions) ? q.answerOptions : []).map((opt, j) => (
                  <label key={j} className={`option-label ${answers[q.id] === opt ? 'selected' : ''}`}>
                    <input type="radio" name={q.id} value={opt} checked={answers[q.id] === opt}
                      onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))} required />
                    <span className="option-letter">{String.fromCharCode(65 + j)}</span>
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <button type="submit" className="button-complete-continue" disabled={isPending}>
            {isPending ? 'Submitting...' : `Submit ${label}`}
          </button>
        </form>
      )}
    </div>
  )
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
  preTest,
  postTest,
  certificate,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [phase, setPhase] = useState(currentPhase)
  const [viewMode, setViewMode] = useState<'OVERVIEW' | 'PLAYER'>('OVERVIEW')

  // Anti-skip state
  const [canComplete, setCanComplete] = useState(false)
  const [watchedSeconds, setWatchedSeconds] = useState(0)
  const [scrollPercent, setScrollPercent] = useState(0)
  const readingRef = useRef<HTMLDivElement>(null)
  const watchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const lessons = useMemo<FlatLesson[]>(() => modules.flatMap((module) => (
    module.lessons.map((lesson) => ({
      ...lesson, moduleTitle: module.title, moduleSortOrder: module.sortOrder, isLocked: module.isLocked,
    }))
  )), [modules])

  const firstAvailableLesson = lessons.find((l) => !l.isLocked)
  const firstIncompleteLesson = lessons.find((l) => !l.isLocked && l.progressStatus !== 'COMPLETED')
  const [activeLessonId, setActiveLessonId] = useState((firstIncompleteLesson ?? firstAvailableLesson)?.id ?? lessons[0]?.id ?? '')
  const [localStatuses, setLocalStatuses] = useState<Record<string, LessonProgressState>>({})

  const activeLesson = lessons.find((l) => l.id === activeLessonId) ?? firstAvailableLesson ?? lessons[0]
  const activeIndex = activeLesson ? lessons.findIndex((l) => l.id === activeLesson.id) : -1
  const nextLesson = lessons.slice(activeIndex + 1).find((l) => !l.isLocked) ?? null

  // Reset anti-skip when lesson changes
  useEffect(() => {
    setCanComplete(false)
    setWatchedSeconds(0)
    setScrollPercent(0)
    if (watchIntervalRef.current) clearInterval(watchIntervalRef.current)

    if (!activeLesson) return

    const status = localStatuses[activeLesson.id] ?? activeLesson.progressStatus
    if (status === 'COMPLETED') {
      setCanComplete(true)
      return
    }

    if (activeLesson.lessonType === 'VIDEO') {
      // Start watch timer — user must watch required duration
      const requiredSeconds = (activeLesson.durationMinutes ?? 1) * 60 * 0.95
      let elapsed = 0
      watchIntervalRef.current = setInterval(() => {
        elapsed += 1
        setWatchedSeconds(elapsed)
        if (elapsed >= requiredSeconds) {
          setCanComplete(true)
        }
        // Heartbeat: save progress every 15s
        if (elapsed % 15 === 0) {
          updateWatchProgressAction(activeLesson.id, courseId, elapsed)
        }
      }, 1000)
    } else if (activeLesson.lessonType === 'READING' || activeLesson.lessonType === 'DOCUMENT') {
      // Scroll tracking handled by scroll handler
    } else if (activeLesson.lessonType === 'SLIDE_DECK') {
      // Completion is handled by onSectionChange callback when user reaches the last slide
    } else {
      // Other lesson types — allow completion after 10 seconds
      let elapsed = 0
      watchIntervalRef.current = setInterval(() => {
        elapsed += 1
        setWatchedSeconds(elapsed)
        if (elapsed >= 10) {
          setCanComplete(true)
          if (watchIntervalRef.current) clearInterval(watchIntervalRef.current)
        }
      }, 1000)
    }

    return () => {
      if (watchIntervalRef.current) clearInterval(watchIntervalRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLessonId])

  // Scroll tracking for reading content
  const handleReadingScroll = useCallback(() => {
    const el = readingRef.current
    if (!el) return
    const percent = Math.round(((el.scrollTop + el.clientHeight) / el.scrollHeight) * 100)
    setScrollPercent(percent)
    if (percent >= 95) setCanComplete(true)
  }, [])

  const totalDurationMinutes = lessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0)
  const formattedTotalDuration = totalDurationMinutes > 0
    ? (totalDurationMinutes < 60 ? `${totalDurationMinutes} mins` : `${Math.floor(totalDurationMinutes / 60)}h ${totalDurationMinutes % 60}m`)
    : 'Self-Paced'

  const objectivesList = courseObjectives.length > 0 ? courseObjectives : [
    'Understand NAFDAC QMS regulatory compliance and quality assurance guidelines.',
    'Master operational protocols through interactive readings and video demonstrations.',
    'Pass module phase gates and final post-test assessment to earn your official NAFDAC Certificate.',
  ]

  if (viewMode === 'OVERVIEW') {
    return (
      <div className="subpage-shell" style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Navigation Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <Link href="/dashboard" className="subpage-back" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#475569', textDecoration: 'none', fontWeight: 600 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
            Dashboard
          </Link>
          <div style={{ display: 'flex', gap: '0.5rem', background: '#e2e8f0', padding: '0.25rem', borderRadius: '8px' }}>
            <button
              onClick={() => setViewMode('OVERVIEW')}
              style={{ padding: '0.4rem 1rem', borderRadius: '6px', border: 'none', background: '#ffffff', color: '#0f172a', fontWeight: 600, cursor: 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
            >
              Overview & Objectives
            </button>
            <button
              onClick={() => setViewMode('PLAYER')}
              style={{ padding: '0.4rem 1rem', borderRadius: '6px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 600, cursor: 'pointer' }}
            >
              Interactive Player →
            </button>
          </div>
        </div>

        {/* Hero Banner */}
        <header className="feature-panel" style={{ background: 'linear-gradient(135deg, #0f2b48 0%, #1e3a5f 100%)', color: '#ffffff', borderRadius: '16px', padding: '2.5rem 2rem', marginBottom: '2rem', boxShadow: '0 10px 25px rgba(15, 43, 72, 0.2)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', alignItems: 'center' }}>
            <span className="course-code" style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', padding: '0.25rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700 }}>
              {courseCode}
            </span>
            {courseCategory && (
              <span style={{ background: 'rgba(255,255,255,0.1)', color: '#e2e8f0', padding: '0.25rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem' }}>
                {courseCategory}
              </span>
            )}
            {isMandatory && (
              <span className="mandatory-badge" style={{ background: '#ef4444', color: '#ffffff', padding: '0.25rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700 }}>
                Mandatory Training
              </span>
            )}
          </div>

          <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 1rem 0', color: '#ffffff', lineHeight: 1.2 }}>
            {courseTitle}
          </h1>

          <p style={{ fontSize: '1.05rem', color: '#cbd5e1', maxWidth: '750px', margin: '0 0 2rem 0', lineHeight: 1.6 }}>
            {courseDescription}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
            <button
              onClick={() => setViewMode('PLAYER')}
              className="button-primary"
              style={{ padding: '0.85rem 2rem', fontSize: '1.05rem', fontWeight: 700, borderRadius: '8px', background: '#2563eb', border: 'none', color: '#ffffff', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)' }}
            >
              <span>{progress.percent > 0 ? 'Resume Training' : 'Start Course'}</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </button>

            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem', color: '#e2e8f0' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                Estimated Time: <strong>{formattedTotalDuration}</strong>
              </span>
              {defaultDeadlineDays && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                  Completion Window: <strong>{defaultDeadlineDays} days</strong>
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                Progress: <strong>{progress.percent}% ({progress.label})</strong>
              </span>
            </div>
          </div>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
          {/* Main Column */}
          <div>
            {/* Learning Objectives */}
            <section style={{ background: '#ffffff', borderRadius: '12px', padding: '1.75rem', marginBottom: '2rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <h3 style={{ fontSize: '1.25rem', margin: '0 0 1rem 0', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><path d="M12 8v4l3 3"></path></svg>
                What You Will Learn (Learning Objectives)
              </h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {objectivesList.map((obj, i) => (
                  <li key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', fontSize: '0.95rem', color: '#334155', lineHeight: 1.5 }}>
                    <span style={{ background: '#dbeafe', color: '#2563eb', width: '22px', height: '22px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, marginTop: '2px' }}>✓</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Course Syllabus / Module Roadmap */}
            <section style={{ background: '#ffffff', borderRadius: '12px', padding: '1.75rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.25rem', margin: 0, color: '#0f172a' }}>
                  Course Syllabus & Module Breakdown
                </h3>
                <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                  {modules.length} Module{modules.length !== 1 ? 's' : ''} • {lessons.length} Lesson{lessons.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {modules.map((mod, index) => (
                  <div key={mod.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                    <div style={{ background: '#f8fafc', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ background: mod.isLocked ? '#cbd5e1' : '#2563eb', color: '#ffffff', fontSize: '0.75rem', fontWeight: 700, padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                          Module {index + 1}
                        </span>
                        <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>{mod.title}</h4>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>
                        {mod.progressLabel}
                      </span>
                    </div>

                    <div style={{ padding: '0.75rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {mod.lessons.map((les) => (
                        <div key={les.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', color: '#475569', padding: '0.4rem 0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <span style={{ color: '#64748b', fontSize: '0.75rem', background: '#f1f5f9', padding: '0.15rem 0.4rem', borderRadius: '3px' }}>
                              {les.lessonType}
                            </span>
                            <span>{les.title}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            {les.durationMinutes && <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{les.durationMinutes} min</span>}
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: les.progressStatus === 'COMPLETED' ? '#16a34a' : '#64748b' }}>
                              {les.progressStatus === 'COMPLETED' ? '✓ Completed' : 'Not Started'}
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Phase Gate Indicator */}
                      <div style={{ background: '#f0fdf4', border: '1px dashed #bbf7d0', borderRadius: '6px', padding: '0.5rem 0.75rem', fontSize: '0.8rem', color: '#166534', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        <span><strong>Module Phase Gate:</strong> Complete all lessons & pass Module {index + 1} Quiz to unlock Module {index + 2 <= modules.length ? index + 2 : 'Completion'}.</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.5rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)', position: 'sticky', top: '2rem' }}>
              <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                Requirements & Certificate
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: '#475569' }}>
                <li style={{ display: 'flex', gap: '0.5rem' }}>
                  <span>📌</span>
                  <span><strong>100% Lesson Completion</strong>: Watch videos & review SOP readings.</span>
                </li>
                <li style={{ display: 'flex', gap: '0.5rem' }}>
                  <span>📝</span>
                  <span><strong>Module Phase Gates</strong>: Pass in-training quizzes to advance.</span>
                </li>
                <li style={{ display: 'flex', gap: '0.5rem' }}>
                  <span>🎓</span>
                  <span><strong>Official Certificate</strong>: Awarded automatically upon post-test pass.</span>
                </li>
              </ul>

              <button
                onClick={() => setViewMode('PLAYER')}
                className="button-primary"
                style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem', fontWeight: 700, borderRadius: '8px', background: '#2563eb', border: 'none', color: '#ffffff', cursor: 'pointer', textAlign: 'center' }}
              >
                {progress.percent > 0 ? 'Resume Training' : 'Start Course Now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  function openLesson(lesson: FlatLesson) {
    if (lesson.isLocked || phase !== 'TRAINING') return
    setActiveLessonId(lesson.id)
  }

  function completeLesson() {
    startTransition(async () => {
      await markLessonProgressAction(courseId, activeLesson.id, 'COMPLETED', watchedSeconds)
      setLocalStatuses((c) => ({ ...c, [activeLesson.id]: 'COMPLETED' }))
      if (nextLesson) {
        setActiveLessonId(nextLesson.id)
      } else {
        // All lessons complete — check if post-test needed
        if (postTest && !postTest.isPassed) {
          setPhase('POST_TEST')
        } else {
          setPhase('COMPLETED')
        }
      }
      router.refresh()
    })
  }

  // ── Phase: PRE-TEST ──
  if (phase === 'PRE_TEST' && preTest) {
    return (
      <div className="modern-player-layout phase-gate-layout">
        <main className="modern-player-main">
          <div className="modern-player-controls">
            <Link href="/dashboard" className="button-exit">Exit course</Link>
          </div>
          <AssessmentPanel courseId={courseId} test={preTest} label="Pre-Test"
            onComplete={() => { setPhase('TRAINING'); router.refresh() }} />
        </main>
      </div>
    )
  }

  // ── Phase: POST-TEST ──
  if (phase === 'POST_TEST' && postTest) {
    return (
      <div className="modern-player-layout phase-gate-layout">
        <main className="modern-player-main">
          <div className="modern-player-controls">
            <Link href="/dashboard" className="button-exit">Exit course</Link>
          </div>
          <AssessmentPanel courseId={courseId} test={postTest} label="Post-Test"
            onComplete={() => { if (postTest.isPassed || true) { router.refresh() } }} />
        </main>
      </div>
    )
  }

  // ── Phase: COMPLETED ──
  if (phase === 'COMPLETED') {
    return (
      <div className="modern-player-layout phase-gate-layout">
        <main className="modern-player-main">
          <div className="modern-player-controls">
            <Link href="/dashboard" className="button-exit">Return to Dashboard</Link>
          </div>
          <div className="phase-gate-panel completion-panel">
            <div className="completion-icon">🎓</div>
            <h2 className="phase-gate-title">Course Completed!</h2>
            <p className="phase-gate-subtitle">Congratulations on completing <strong>{courseTitle}</strong></p>
            {certificate && (
              <div className="certificate-info">
                <p>Certificate: <strong>{certificate.certificateNumber}</strong></p>
                <p>Issued: {new Date(certificate.issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
            )}
            <Link href="/certificates" className="button-complete-continue">View Certificates</Link>
          </div>
        </main>
      </div>
    )
  }

  // ── Phase: TRAINING ──
  if (!activeLesson) {
    return (
      <div className="player-empty">
        <h3>No sections have been added yet</h3>
            <Link href="/dashboard" className="button-primary">Return to Dashboard</Link>
      </div>
    )
  }

  let frameUrl = null
  if (activeLesson) {
    let rawUrl = activeLesson.lessonType === 'VIDEO'
      ? activeLesson.streamEmbedUrl || activeLesson.streamVideoUrl
      : activeLesson.slideDeckUrl

    if (rawUrl) {
      // If it's a direct file upload from Firebase Storage, wrap it in Office Web Viewer so it renders perfectly
      if (activeLesson.lessonType === 'SLIDE_DECK' && rawUrl.includes('firebasestorage')) {
        rawUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(rawUrl)}`
      }
      frameUrl = extractFrameUrl(rawUrl)
    }
  }

  const lessonStatus = localStatuses[activeLesson.id] ?? activeLesson.progressStatus
  const isAlreadyComplete = lessonStatus === 'COMPLETED'
  const requiredDuration = (activeLesson.durationMinutes ?? 1) * 60

  return (
    <div className={`modern-player-layout ${!isSidebarOpen ? 'sidebar-closed' : ''}`}>
      {/* LEFT SIDEBAR */}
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
          {modules.map((module) => {
            const isModuleActive = activeLesson.moduleTitle === module.title
            return (
              <div key={module.id} className="modern-nav-group">
                <div className="modern-nav-group-title" data-active={isModuleActive}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>
                  <span>{module.title}</span>
                </div>
                
                {isModuleActive && (
                  <div className="modern-nav-lessons">
                    {module.lessons.map((lesson) => {
                      const lStatus = localStatuses[lesson.id] ?? lesson.progressStatus
                      const isLessonActive = lesson.id === activeLesson.id
                      const isDone = lStatus === 'COMPLETED'
                      // Sequential gating: can only access current or completed lessons
                      const lessonIdx = lessons.findIndex(l => l.id === lesson.id)
                      const prevLesson = lessonIdx > 0 ? lessons[lessonIdx - 1] : null
                      const prevDone = !prevLesson || (localStatuses[prevLesson.id] ?? prevLesson.progressStatus) === 'COMPLETED'
                      const isAccessible = isDone || (prevDone && !module.isLocked)

                      return (
                        <button key={lesson.id} type="button"
                          onClick={() => isAccessible && openLesson({ ...lesson, moduleTitle: module.title, moduleSortOrder: module.sortOrder, isLocked: module.isLocked })}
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
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className={`modern-player-main ${activeLesson?.lessonType === 'SLIDE_DECK' ? 'no-scroll' : ''}`}>
        <div className="modern-player-controls">
          <button className="icon-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label="Toggle sidebar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
          </button>
          <div className="control-actions">
            <Link href="/dashboard" className="button-exit">Exit course</Link>
          </div>
        </div>

        {activeLesson.lessonType !== 'SLIDE_DECK' && (
          <div className="modern-hero-banner" style={{ backgroundImage: 'linear-gradient(135deg, #0d83c2 0%, #064e3b 100%)' }}>
             <div className="hero-overlay">
               <span className="hero-lesson-meta">Lesson {Math.max(activeIndex + 1, 1)} of {lessons.length}</span>
               <h1>{activeLesson.moduleTitle}</h1>
             </div>
          </div>
        )}

        {activeLesson.lessonType !== 'SLIDE_DECK' && (
          <div className="modern-module-banner">
            <h2>{activeLesson.title}</h2>
            {activeLesson.lessonType === 'VIDEO' && !isAlreadyComplete && (
              <div className="anti-skip-indicator">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <span>{Math.floor(watchedSeconds / 60)}:{String(watchedSeconds % 60).padStart(2, '0')} / {activeLesson.durationMinutes ?? 1}:00</span>
              </div>
            )}
          </div>
        )}

        <div className={activeLesson.lessonType === 'SLIDE_DECK' ? "modern-lesson-content-full" : "modern-lesson-content"}>
          {activeLesson.lessonType === 'SMART_DECK' ? (
            <SmartDeckPlayer slidesRawJson={activeLesson.contentBody || '[]'} onComplete={completeLesson} />
          ) : (
            <>
              <div className="lesson-body-content">
                {activeLesson.lessonType === 'VIDEO' && frameUrl && (
                  <div className="video-container-antiskip">
                    <iframe className="modern-media-frame" src={frameUrl} allow="autoplay; fullscreen" allowFullScreen />
                    {!isAlreadyComplete && !canComplete && (
                      <div className="antiskip-overlay">
                        <span>Please watch the full video to continue</span>
                      </div>
                    )}
                  </div>
                )}

                {activeLesson.lessonType === 'SLIDE_DECK' && (() => {
                  // Check if contentBody has parsed sections (JSON array)
                  let parsedSections = null
                  try {
                    if (activeLesson.contentBody && activeLesson.contentBody.startsWith('[')) {
                      parsedSections = JSON.parse(activeLesson.contentBody)
                    }
                  } catch { /* not JSON, fall back to file viewer */ }

                  if (parsedSections && Array.isArray(parsedSections) && parsedSections.length > 0) {
                    return (
                      <SectionViewerClient 
                        sections={parsedSections} 
                        courseTitle={activeLesson.title} 
                        onSectionChange={(idx) => {
                          if (idx === parsedSections.length - 1) {
                            setCanComplete(true)
                          }
                        }}
                      />
                    )
                  }

                  // Fallback: render the file via iframe/PDF viewer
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

                {(activeLesson.lessonType === 'READING' || activeLesson.lessonType === 'DOCUMENT') && (
                  <div className="modern-reading-text reading-scroll-track" ref={readingRef} onScroll={handleReadingScroll}>
                    {readingParagraphs(activeLesson.contentBody, activeLesson.description).map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                    {!isAlreadyComplete && (
                      <div className="scroll-progress-bar">
                        <div className="scroll-progress-fill" style={{ width: `${scrollPercent}%` }} />
                        <span>{scrollPercent < 95 ? `Scroll to continue (${scrollPercent}%)` : '✓ Ready to continue'}</span>
                      </div>
                    )}
                  </div>
                )}

                {activeLesson.resourceUrl && (
                  <a className="doc-link" href={activeLesson.resourceUrl} target="_blank" rel="noreferrer">
                    Open reference document
                  </a>
                )}
              </div>

              {/* For SLIDE_DECK: only show button once they reach the last slide */}
              {(activeLesson.lessonType !== 'SLIDE_DECK' || canComplete || isAlreadyComplete) && (
                <div className="modern-lesson-actions">
                  <button type="button" className="button-complete-continue"
                    disabled={isPending || (!canComplete && !isAlreadyComplete)}
                    onClick={() => completeLesson()}
                  >
                    {isPending ? 'Saving...' : !canComplete && !isAlreadyComplete
                      ? (activeLesson.lessonType === 'VIDEO'
                          ? `Watch to continue (${Math.round((watchedSeconds / requiredDuration) * 100)}%)`
                          : 'Complete the content to continue')
                      : nextLesson ? 'Complete & Continue' : 'Finish Course'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
