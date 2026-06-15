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
  courseTitle: string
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
            <span>{test.questions.length} question{test.questions.length !== 1 ? 's' : ''}</span>
            {label === 'Post-Test' && <span>Pass score: {test.passScore}%</span>}
            {test.maxAttempts && <span>Max attempts: {test.maxAttempts}</span>}
          </div>

          {test.questions.map((q, i) => (
            <div key={q.id} className="assessment-question-card">
              <p className="question-text"><span className="q-num">{i + 1}.</span> {q.questionText}</p>
              <div className="question-options">
                {q.answerOptions.map((opt, j) => (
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
export function CourseReaderClient({ courseId, courseTitle, modules, progress, currentPhase, preTest, postTest, certificate }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [phase, setPhase] = useState(currentPhase)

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
