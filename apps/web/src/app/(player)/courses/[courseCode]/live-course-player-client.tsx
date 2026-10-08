'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { CourseDetail, PrePostTestView, Certificate } from '@/modules/courses/types'
import type { TrainingSessionDetail, TrainingSession } from '@/modules/live-training/types'
import { LiveClassroomView } from '@/components/live-classroom-view'
import { TimedLiveAssessment } from '@/components/timed-live-assessment'
import { CourseReaderClient } from './course-reader-client'
import { submitSessionAttendanceAction, submitTrainerEvaluationAction } from '@/modules/live-training/actions'

type Props = {
  courseId: string
  courseCode: string
  courseTitle: string
  courseDescription: string
  courseCategory: string | null
  courseObjectives: string[]
  isMandatory: boolean
  defaultDeadlineDays: number | null
  modules: CourseDetail['modules']
  progress: { percent: number; label: string }
  currentPhase: CourseDetail['currentPhase']
  lastActiveLessonId?: string | null
  preTest: PrePostTestView | null
  postTest: PrePostTestView | null
  certificate: Certificate | null
  isPreviewMode?: boolean
  currentUser: {
    id: string
    name: string
    role: string
    department?: string | null
  }
  activeLiveSession: TrainingSessionDetail | null
  allLiveSessions: TrainingSession[]
}

type LiveStage = 'PRE_TEST' | 'LIVE_CLASSROOM' | 'POST_TEST' | 'ATTENDANCE'

export function LiveCoursePlayerClient({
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
  lastActiveLessonId,
  preTest,
  postTest,
  certificate,
  isPreviewMode,
  currentUser,
  activeLiveSession,
  allLiveSessions,
}: Props) {
  const hasSupplementaryMaterials = modules.some((m) => m.lessons.length > 0)
  const [activeTab, setActiveTab] = useState<'LIVE' | 'MATERIALS'>('LIVE')

  // Completion state tracking
  const hasPreTestQuestions = Boolean(preTest && Array.isArray(preTest.questions) && preTest.questions.length > 0)
  const hasPostTestQuestions = Boolean(postTest && Array.isArray(postTest.questions) && postTest.questions.length > 0)

  const [preTestCompleted, setPreTestCompleted] = useState<boolean>(() => {
    if (!hasPreTestQuestions) return true
    return Boolean(preTest?.isCompleted)
  })

  const [postTestCompleted, setPostTestCompleted] = useState<boolean>(() => {
    if (!hasPostTestQuestions) return true
    return Boolean(postTest?.isCompleted)
  })

  const [attendanceVerified, setAttendanceVerified] = useState<boolean>(() => {
    return Boolean(activeLiveSession?.attendance)
  })

  // Determine initial stage
  const [currentStage, setCurrentStage] = useState<LiveStage>(() => {
    if (hasPreTestQuestions && !preTest?.isCompleted) {
      return 'PRE_TEST'
    }
    if (attendanceVerified) {
      return 'ATTENDANCE'
    }
    if (hasPostTestQuestions && postTest?.isCompleted) {
      return 'ATTENDANCE'
    }
    return 'LIVE_CLASSROOM'
  })

  // Attendance form state
  const [attendanceCodeInput, setAttendanceCodeInput] = useState('')
  const [attendanceActionMsg, setAttendanceActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [evaluationActionMsg, setEvaluationActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const isHost =
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'SUPERVISOR' ||
    (activeLiveSession && activeLiveSession.createdById === currentUser.id)

  const canAccessLiveClassroom = preTestCompleted || !hasPreTestQuestions
  const canAccessPostTest = canAccessLiveClassroom
  const canAccessAttendance = postTestCompleted || !hasPostTestQuestions

  // Handle stage switching with permission guards
  function handleSelectStage(stage: LiveStage) {
    if (stage === 'PRE_TEST') {
      setCurrentStage('PRE_TEST')
      return
    }
    if (stage === 'LIVE_CLASSROOM') {
      if (!canAccessLiveClassroom && !isPreviewMode) return
      setCurrentStage('LIVE_CLASSROOM')
      return
    }
    if (stage === 'POST_TEST') {
      if (!canAccessPostTest && !isPreviewMode) return
      setCurrentStage('POST_TEST')
      return
    }
    if (stage === 'ATTENDANCE') {
      if (!canAccessAttendance && !isPreviewMode) return
      setCurrentStage('ATTENDANCE')
      return
    }
  }

  // Attendance verification action
  function handleVerifyAttendance(e: React.FormEvent) {
    e.preventDefault()
    if (!activeLiveSession) {
      setAttendanceActionMsg({ type: 'error', text: 'No live training session is active for this course.' })
      return
    }
    if (!attendanceCodeInput.trim()) {
      setAttendanceActionMsg({ type: 'error', text: 'Please enter the attendance code provided by the trainer.' })
      return
    }

    setAttendanceActionMsg(null)
    startTransition(async () => {
      try {
        const formData = new FormData()
        formData.append('attendanceCode', attendanceCodeInput.trim())
        const res = await submitSessionAttendanceAction(activeLiveSession.id, courseId, formData)
        if (res.success) {
          setAttendanceVerified(true)
          setAttendanceActionMsg({
            type: 'success',
            text: res.message || 'Official attendance verified and timestamped.',
          })
        } else {
          setAttendanceActionMsg({ type: 'error', text: res.message || 'Invalid attendance code.' })
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error verifying attendance code.'
        setAttendanceActionMsg({ type: 'error', text: msg })
      }
    })
  }

  // Trainer evaluation action
  function handleTrainerEvaluation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!activeLiveSession) return
    const formData = new FormData(e.currentTarget)
    setEvaluationActionMsg(null)
    startTransition(async () => {
      try {
        const res = await submitTrainerEvaluationAction(activeLiveSession.id, courseId, formData)
        if (res.success) {
          setEvaluationActionMsg({ type: 'success', text: 'Evaluation feedback successfully submitted. Thank you!' })
        } else {
          setEvaluationActionMsg({ type: 'error', text: res.message || 'Failed to submit evaluation.' })
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error submitting evaluation.'
        setEvaluationActionMsg({ type: 'error', text: msg })
      }
    })
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Universal Navigation Bar */}
      <header
        style={{
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '0.75rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid #1e293b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <Link
            href="/dashboard"
            style={{
              color: '#94a3b8',
              textDecoration: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            ← Academy Dashboard
          </Link>
          <div style={{ width: '1px', height: '18px', backgroundColor: '#334155' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              style={{
                backgroundColor: '#0f5132',
                color: '#ffffff',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '4px',
                letterSpacing: '0.04em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  display: 'inline-block',
                }}
              />
              LIVE TRAINING
            </span>
            {isPreviewMode && (
              <span
                style={{
                  backgroundColor: '#fef3c7',
                  color: '#92400e',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '4px',
                  letterSpacing: '0.04em',
                }}
              >
                AUTHOR PREVIEW
              </span>
            )}
            <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#f8fafc' }}>
              {courseCode}: {courseTitle}
            </span>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('LIVE')}
            style={{
              backgroundColor: activeTab === 'LIVE' ? '#0f5132' : '#1e293b',
              color: '#ffffff',
              border: activeTab === 'LIVE' ? '1px solid #10b981' : '1px solid #334155',
              padding: '0.45rem 0.95rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Live Training Console
          </button>

          {hasSupplementaryMaterials && (
            <button
              type="button"
              onClick={() => setActiveTab('MATERIALS')}
              style={{
                backgroundColor: activeTab === 'MATERIALS' ? '#0f5132' : '#1e293b',
                color: '#ffffff',
                border: activeTab === 'MATERIALS' ? '1px solid #10b981' : '1px solid #334155',
                padding: '0.45rem 0.95rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Handouts &amp; Materials
            </button>
          )}

          {isHost && (
            <Link
              href={`/admin/courses/${courseCode}`}
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                color: '#cbd5e1',
                border: '1px solid #475569',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Studio Controls ↗
            </Link>
          )}
        </div>
      </header>

      {/* Author Preview Notice */}
      {isPreviewMode && (
        <div
          style={{
            backgroundColor: '#fffbeb',
            borderBottom: '1px solid #fde68a',
            padding: '0.65rem 1.5rem',
            color: '#92400e',
            fontSize: '0.82rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <span>
            <strong>Author Preview Active:</strong> All 4 stages are unlocked for inspection. You can test each stage (Pre-Test, Virtual Classroom, Post-Test, and Attendance PIN) using the tabs below.
          </span>
          <Link
            href={`/admin/courses/${courseCode}`}
            style={{
              color: '#78350f',
              fontWeight: 700,
              fontSize: '0.8rem',
              textDecoration: 'underline',
            }}
          >
            Back to Studio Controls →
          </Link>
        </div>
      )}

      {/* Main Tab Content */}
      {activeTab === 'LIVE' ? (
        <div>
          {/* 4-Stage Stepper Bar */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              padding: '1rem 1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}
          >
            <div
              style={{
                maxWidth: '1080px',
                margin: '0 auto',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0.75rem',
              }}
            >
              {/* STEP 1: PRE-TEST */}
              <button
                type="button"
                onClick={() => handleSelectStage('PRE_TEST')}
                style={{
                  textAlign: 'left',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: currentStage === 'PRE_TEST' ? '2px solid #0f5132' : '1px solid #e2e8f0',
                  backgroundColor: currentStage === 'PRE_TEST' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Stage 1
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: preTestCompleted ? '#ecfdf5' : '#fef3c7',
                      color: preTestCompleted ? '#065f46' : '#92400e',
                    }}
                  >
                    {!hasPreTestQuestions ? 'Not Required' : preTestCompleted ? 'Completed' : '5-Min Timed'}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: currentStage === 'PRE_TEST' ? '#0f5132' : '#0f172a' }}>
                  Baseline Pre-Test
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                  {!hasPreTestQuestions
                    ? 'No diagnostic required'
                    : preTestCompleted
                    ? `Score: ${preTest?.bestScore ?? 100}%`
                    : '5-minute auto-submit'}
                </div>
              </button>

              {/* STEP 2: LIVE CLASSROOM */}
              <button
                type="button"
                onClick={() => handleSelectStage('LIVE_CLASSROOM')}
                disabled={!canAccessLiveClassroom && !isPreviewMode}
                style={{
                  textAlign: 'left',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: currentStage === 'LIVE_CLASSROOM' ? '2px solid #0f5132' : '1px solid #e2e8f0',
                  backgroundColor: currentStage === 'LIVE_CLASSROOM' ? '#f0fdf4' : !canAccessLiveClassroom ? '#f8fafc' : '#ffffff',
                  opacity: canAccessLiveClassroom || isPreviewMode ? 1 : 0.6,
                  cursor: canAccessLiveClassroom || isPreviewMode ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Stage 2
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: !canAccessLiveClassroom ? '#f1f5f9' : '#ecfdf5',
                      color: !canAccessLiveClassroom ? '#64748b' : '#065f46',
                    }}
                  >
                    {!canAccessLiveClassroom ? 'Locked' : 'Classroom'}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: currentStage === 'LIVE_CLASSROOM' ? '#0f5132' : '#0f172a' }}>
                  Virtual Classroom
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                  {!canAccessLiveClassroom ? 'Requires Pre-Test' : 'WebRTC / Teams Room'}
                </div>
              </button>

              {/* STEP 3: POST-TEST */}
              <button
                type="button"
                onClick={() => handleSelectStage('POST_TEST')}
                disabled={!canAccessPostTest && !isPreviewMode}
                style={{
                  textAlign: 'left',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: currentStage === 'POST_TEST' ? '2px solid #0f5132' : '1px solid #e2e8f0',
                  backgroundColor: currentStage === 'POST_TEST' ? '#f0fdf4' : !canAccessPostTest ? '#f8fafc' : '#ffffff',
                  opacity: canAccessPostTest || isPreviewMode ? 1 : 0.6,
                  cursor: canAccessPostTest || isPreviewMode ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Stage 3
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: !canAccessPostTest ? '#f1f5f9' : postTestCompleted ? '#ecfdf5' : '#fef3c7',
                      color: !canAccessPostTest ? '#64748b' : postTestCompleted ? '#065f46' : '#92400e',
                    }}
                  >
                    {!hasPostTestQuestions
                      ? 'Not Required'
                      : !canAccessPostTest
                      ? 'Locked'
                      : postTestCompleted
                      ? 'Completed'
                      : '5-Min Timed'}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: currentStage === 'POST_TEST' ? '#0f5132' : '#0f172a' }}>
                  Final Post-Test
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                  {!hasPostTestQuestions
                    ? 'No final test'
                    : postTestCompleted
                    ? `Score: ${postTest?.bestScore ?? 100}%`
                    : '5-minute auto-submit'}
                </div>
              </button>

              {/* STEP 4: ATTENDANCE PIN */}
              <button
                type="button"
                onClick={() => handleSelectStage('ATTENDANCE')}
                disabled={!canAccessAttendance && !isPreviewMode}
                style={{
                  textAlign: 'left',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: currentStage === 'ATTENDANCE' ? '2px solid #0f5132' : '1px solid #e2e8f0',
                  backgroundColor: currentStage === 'ATTENDANCE' ? '#f0fdf4' : !canAccessAttendance ? '#f8fafc' : '#ffffff',
                  opacity: canAccessAttendance || isPreviewMode ? 1 : 0.6,
                  cursor: canAccessAttendance || isPreviewMode ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Stage 4
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: attendanceVerified ? '#ecfdf5' : !canAccessAttendance ? '#f1f5f9' : '#e0e7ff',
                      color: attendanceVerified ? '#065f46' : !canAccessAttendance ? '#64748b' : '#3730a3',
                    }}
                  >
                    {attendanceVerified ? 'Verified' : !canAccessAttendance ? 'Locked' : 'PIN Entry'}
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: currentStage === 'ATTENDANCE' ? '#0f5132' : '#0f172a' }}>
                  Attendance Verification
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                  {attendanceVerified ? 'ISO Compliance Logged' : '6-digit attendance code'}
                </div>
              </button>
            </div>
          </div>

          {/* Active Stage Body */}
          <div style={{ padding: '1.5rem', maxWidth: '1120px', margin: '0 auto' }}>
            {/* ── STAGE 1: PRE-TEST ── */}
            {currentStage === 'PRE_TEST' && (
              <div>
                {preTest && hasPreTestQuestions ? (
                  <TimedLiveAssessment
                    courseId={courseId}
                    assessment={preTest}
                    stageType="PRE_TEST"
                    timeLimitSeconds={300}
                    isAlreadyCompleted={preTestCompleted}
                    onComplete={() => {
                      setPreTestCompleted(true)
                    }}
                    onProceedNext={() => {
                      setCurrentStage('LIVE_CLASSROOM')
                    }}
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
                    <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase' }}>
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
                      onClick={() => setCurrentStage('LIVE_CLASSROOM')}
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
            )}

            {/* ── STAGE 2: LIVE CLASSROOM ── */}
            {currentStage === 'LIVE_CLASSROOM' && (
              <div>
                {!canAccessLiveClassroom && !isPreviewMode ? (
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
                    <span style={{ backgroundColor: '#fef3c7', color: '#92400e', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase' }}>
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
                      onClick={() => setCurrentStage('PRE_TEST')}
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
                ) : activeLiveSession ? (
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
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }} />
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
                        onClick={() => setCurrentStage('POST_TEST')}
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
                      onNavigateToPostTest={() => setCurrentStage('POST_TEST')}
                    />
                  </div>
                ) : (
                  <div style={{ maxWidth: '720px', margin: '3rem auto', padding: '2.5rem', backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 8px 30px rgba(0,0,0,0.04)', textAlign: 'center' }}>
                    <span style={{ backgroundColor: '#ecfdf5', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Live Classroom Lobby
                    </span>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
                      {courseTitle}
                    </h2>
                    <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '520px', margin: '0 auto 2rem' }}>
                      {courseDescription || 'This training is delivered as an interactive virtual masterclass. The facilitator is currently finalizing the session schedule.'}
                    </p>

                    {isHost ? (
                      <div style={{ backgroundColor: '#f0fdf4', border: '1.5px solid #a7f3d0', borderRadius: '12px', padding: '1.5rem', marginBottom: '1.5rem' }}>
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
                      <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.5rem', color: '#475569', fontSize: '0.9rem' }}>
                        The live session date will be announced shortly. You will receive an official notification and email invite once the classroom opens.
                      </div>
                    )}

                    {/* Quick Link to Post-Test if available */}
                    {hasPostTestQuestions && (
                      <div style={{ marginTop: '1.5rem' }}>
                        <button
                          type="button"
                          onClick={() => setCurrentStage('POST_TEST')}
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
                )}
              </div>
            )}

            {/* ── STAGE 3: POST-TEST ── */}
            {currentStage === 'POST_TEST' && (
              <div>
                {postTest && hasPostTestQuestions ? (
                  <TimedLiveAssessment
                    courseId={courseId}
                    assessment={postTest}
                    stageType="POST_TEST"
                    timeLimitSeconds={300}
                    isAlreadyCompleted={postTestCompleted}
                    onComplete={() => {
                      setPostTestCompleted(true)
                    }}
                    onProceedNext={() => {
                      setCurrentStage('ATTENDANCE')
                    }}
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
                    <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase' }}>
                      Stage 3 Not Required
                    </span>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
                      No Final Post-Test Configured
                    </h2>
                    <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                      This course does not require a post-test. Please proceed to Stage 4 to verify your attendance PIN.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCurrentStage('ATTENDANCE')}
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
                      Proceed to Attendance Verification →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── STAGE 4: ATTENDANCE PIN & CERTIFICATION ── */}
            {currentStage === 'ATTENDANCE' && (
              <div
                style={{
                  maxWidth: '680px',
                  margin: '2rem auto',
                  padding: '2.5rem',
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                }}
              >
                {!canAccessAttendance && !isPreviewMode ? (
                  <div style={{ textAlign: 'center' }}>
                    <span style={{ backgroundColor: '#fef3c7', color: '#92400e', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase' }}>
                      Post-Test Incomplete
                    </span>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '1rem 0 0.5rem' }}>
                      Complete Post-Test to Unlock Attendance
                    </h2>
                    <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                      Official ISO 9001 compliance mandates taking the 5-minute post-test before attendance verification is unlocked.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCurrentStage('POST_TEST')}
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
                      Take 5-Minute Post-Test →
                    </button>
                  </div>
                ) : (
                  <div>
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
                          backgroundColor: attendanceVerified ? '#ecfdf5' : '#e0e7ff',
                          color: attendanceVerified ? '#065f46' : '#3730a3',
                          border: `1px solid ${attendanceVerified ? '#a7f3d0' : '#c7d2fe'}`,
                          marginBottom: '0.75rem',
                        }}
                      >
                        {attendanceVerified ? 'Attendance Verified' : 'Stage 4: Final Verification'}
                      </span>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
                        ISO 9001 Attendance &amp; Certification
                      </h2>
                      <p style={{ color: '#64748b', fontSize: '0.92rem', maxWidth: '520px', margin: '0 auto', lineHeight: 1.5 }}>
                        Enter the official 6-digit attendance code announced by the trainer during the live training session.
                      </p>
                    </div>

                    {attendanceActionMsg && (
                      <div
                        style={{
                          padding: '0.75rem 1rem',
                          borderRadius: '8px',
                          marginBottom: '1.5rem',
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          backgroundColor: attendanceActionMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                          color: attendanceActionMsg.type === 'success' ? '#065f46' : '#991b1b',
                          border: `1px solid ${attendanceActionMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                          textAlign: 'center',
                        }}
                      >
                        {attendanceActionMsg.text}
                      </div>
                    )}

                    {attendanceVerified ? (
                      <div
                        style={{
                          backgroundColor: '#f0fdf4',
                          border: '1.5px solid #a7f3d0',
                          borderRadius: '12px',
                          padding: '1.75rem',
                          textAlign: 'center',
                          marginBottom: '2rem',
                        }}
                      >
                        <div style={{ color: '#064e3b', fontWeight: 900, fontSize: '1.25rem', marginBottom: '0.35rem' }}>
                          Official Attendance Confirmed
                        </div>
                        <p style={{ color: '#047857', fontSize: '0.88rem', margin: '0 0 1.25rem', lineHeight: 1.5 }}>
                          Your attendance has been verified, recorded, and logged under ISO 9001 compliance standards. You have satisfied all masterclass requirements.
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <Link
                            href="/dashboard/certificates"
                            style={{
                              backgroundColor: '#0f5132',
                              color: '#ffffff',
                              fontWeight: 800,
                              fontSize: '0.92rem',
                              padding: '0.75rem 1.5rem',
                              borderRadius: '8px',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
                            }}
                          >
                            View Training Certificates →
                          </Link>
                          <Link
                            href="/dashboard"
                            style={{
                              backgroundColor: '#ffffff',
                              color: '#334155',
                              fontWeight: 700,
                              fontSize: '0.92rem',
                              padding: '0.75rem 1.25rem',
                              borderRadius: '8px',
                              textDecoration: 'none',
                              border: '1px solid #cbd5e1',
                            }}
                          >
                            Return to Dashboard
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleVerifyAttendance} style={{ maxWidth: '420px', margin: '0 auto 2rem' }}>
                        <div style={{ marginBottom: '1rem' }}>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem', textAlign: 'center' }}>
                            6-Digit Attendance Code
                          </label>
                          <input
                            type="text"
                            value={attendanceCodeInput}
                            onChange={(e) => setAttendanceCodeInput(e.target.value.toUpperCase())}
                            placeholder="e.g. QMS-2026 or PIN"
                            required
                            maxLength={16}
                            style={{
                              width: '100%',
                              padding: '0.85rem',
                              fontSize: '1.25rem',
                              fontWeight: 900,
                              textAlign: 'center',
                              letterSpacing: '0.1em',
                              textTransform: 'uppercase',
                              borderRadius: '8px',
                              border: '2px solid #0f5132',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isPending}
                          style={{
                            width: '100%',
                            padding: '0.85rem',
                            backgroundColor: '#0f5132',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: '0.95rem',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: isPending ? 'not-allowed' : 'pointer',
                            boxShadow: '0 2px 8px rgba(15,81,50,0.25)',
                          }}
                        >
                          {isPending ? 'Verifying Code...' : 'Submit Attendance Verification'}
                        </button>
                      </form>
                    )}

                    {/* Post-Session Trainer Feedback Form */}
                    <div
                      style={{
                        marginTop: '2rem',
                        paddingTop: '1.75rem',
                        borderTop: '1px solid #e2e8f0',
                      }}
                    >
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem' }}>
                        Trainer Evaluation &amp; Feedback
                      </h3>
                      <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0 0 1rem', lineHeight: 1.5 }}>
                        Provide confidential feedback on session quality and practical relevance to support ongoing curriculum improvements.
                      </p>

                      {evaluationActionMsg && (
                        <div
                          style={{
                            padding: '0.65rem 1rem',
                            borderRadius: '8px',
                            marginBottom: '1rem',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            backgroundColor: evaluationActionMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                            color: evaluationActionMsg.type === 'success' ? '#065f46' : '#991b1b',
                          }}
                        >
                          {evaluationActionMsg.text}
                        </div>
                      )}

                      <form onSubmit={handleTrainerEvaluation} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                              Content Quality (1 to 5)
                            </label>
                            <select name="contentRating" defaultValue="5" style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#ffffff' }}>
                              <option value="5">5 - Excellent</option>
                              <option value="4">4 - Good</option>
                              <option value="3">3 - Satisfactory</option>
                              <option value="2">2 - Fair</option>
                              <option value="1">1 - Unsatisfactory</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                              Trainer Delivery (1 to 5)
                            </label>
                            <select name="trainerRating" defaultValue="5" style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#ffffff' }}>
                              <option value="5">5 - Highly Engaging</option>
                              <option value="4">4 - Good</option>
                              <option value="3">3 - Satisfactory</option>
                              <option value="2">2 - Needs Improvement</option>
                              <option value="1">1 - Ineffective</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                              Job Relevance (1 to 5)
                            </label>
                            <select name="usefulnessRating" defaultValue="5" style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#ffffff' }}>
                              <option value="5">5 - Highly Applicable</option>
                              <option value="4">4 - Helpful</option>
                              <option value="3">3 - Somewhat Useful</option>
                              <option value="2">2 - Limited Relevance</option>
                              <option value="1">1 - Not Applicable</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                            Optional Feedback / Notes
                          </label>
                          <textarea
                            name="comments"
                            rows={2}
                            placeholder="Share suggestions or specific topics you would like covered in follow-up sessions..."
                            style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isPending}
                          style={{
                            alignSelf: 'flex-start',
                            padding: '0.65rem 1.25rem',
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          Submit Session Feedback
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <CourseReaderClient
          key={courseId}
          courseId={courseId}
          courseCode={courseCode}
          courseTitle={courseTitle}
          courseDescription={courseDescription}
          courseCategory={courseCategory}
          courseObjectives={courseObjectives}
          isMandatory={isMandatory}
          defaultDeadlineDays={defaultDeadlineDays}
          modules={modules}
          progress={progress}
          currentPhase={currentPhase}
          lastActiveLessonId={lastActiveLessonId}
          preTest={preTest}
          postTest={postTest}
          certificate={certificate}
          isPreviewMode={isPreviewMode}
          currentUser={currentUser}
        />
      )}
    </div>
  )
}
