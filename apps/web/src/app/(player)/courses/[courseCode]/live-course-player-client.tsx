'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { CourseDetail, PrePostTestView, Certificate } from '@/modules/courses/types'
import type { TrainingSessionDetail, TrainingSession } from '@/modules/live-training/types'
import { CourseReaderClient } from './course-reader-client'
import { submitSessionAttendanceAction, submitTrainerEvaluationAction } from '@/modules/live-training/actions'
import { StagePreTest } from './stages/stage-pre-test'
import { StageClassroom } from './stages/stage-classroom'
import { StagePostTest } from './stages/stage-post-test'
import { StageAttendance } from './stages/stage-attendance'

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
              <StagePreTest
                courseId={courseId}
                preTest={preTest}
                hasPreTestQuestions={hasPreTestQuestions}
                preTestCompleted={preTestCompleted}
                onComplete={() => setPreTestCompleted(true)}
                onProceedNext={() => setCurrentStage('LIVE_CLASSROOM')}
              />
            )}

            {/* ── STAGE 2: LIVE CLASSROOM ── */}
            {currentStage === 'LIVE_CLASSROOM' && (
              <StageClassroom
                courseCode={courseCode}
                courseTitle={courseTitle}
                courseDescription={courseDescription}
                canAccessLiveClassroom={canAccessLiveClassroom}
                isPreviewMode={isPreviewMode}
                isHost={Boolean(isHost)}
                activeLiveSession={activeLiveSession}
                currentUser={currentUser}
                hasPostTestQuestions={hasPostTestQuestions}
                postTestCompleted={postTestCompleted}
                onNavigateToPreTest={() => setCurrentStage('PRE_TEST')}
                onNavigateToPostTest={() => setCurrentStage('POST_TEST')}
              />
            )}

            {/* ── STAGE 3: POST-TEST ── */}
            {currentStage === 'POST_TEST' && (
              <StagePostTest
                courseId={courseId}
                postTest={postTest}
                hasPostTestQuestions={hasPostTestQuestions}
                postTestCompleted={postTestCompleted}
                onComplete={() => setPostTestCompleted(true)}
                onProceedNext={() => setCurrentStage('ATTENDANCE')}
              />
            )}

            {/* ── STAGE 4: ATTENDANCE PIN & CERTIFICATION ── */}
            {currentStage === 'ATTENDANCE' && (
              <StageAttendance
                courseId={courseId}
                canAccessAttendance={canAccessAttendance}
                isPreviewMode={isPreviewMode}
                attendanceVerified={attendanceVerified}
                activeLiveSession={activeLiveSession}
                currentUser={currentUser}
                attendanceCodeInput={attendanceCodeInput}
                setAttendanceCodeInput={setAttendanceCodeInput}
                attendanceActionMsg={attendanceActionMsg}
                evaluationActionMsg={evaluationActionMsg}
                isPending={isPending}
                handleVerifyAttendance={handleVerifyAttendance}
                handleTrainerEvaluation={handleTrainerEvaluation}
                onNavigateToPostTest={() => setCurrentStage('POST_TEST')}
              />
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
