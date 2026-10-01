'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { CourseDetail, PrePostTestView, Certificate } from '@/modules/courses/types'
import type { TrainingSessionDetail, TrainingSession } from '@/modules/live-training/types'
import { LiveClassroomView } from '@/components/live-classroom-view'
import { CourseReaderClient } from './course-reader-client'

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
  const hasAssessments = Boolean(preTest || postTest)

  const [activeTab, setActiveTab] = useState<'LIVE' | 'MATERIALS'>('LIVE')

  const isHost =
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'SUPERVISOR' ||
    (activeLiveSession && activeLiveSession.createdById === currentUser.id)

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Top Universal Mode & Navigation Bar */}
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
                backgroundColor: '#dc2626',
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
                  backgroundColor: '#ffffff',
                  display: 'inline-block',
                }}
              />
              LIVE MASTERCLASS
            </span>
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
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span>🎙️</span> Virtual Classroom
          </button>

          {(hasSupplementaryMaterials || hasAssessments) && (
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
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <span>📚</span> Handouts &amp; Assessments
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
              ⚙️ Studio Settings ↗
            </Link>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      {activeTab === 'LIVE' ? (
        activeLiveSession ? (
          <div>
            <LiveClassroomView
              session={activeLiveSession}
              currentUserId={currentUser.id}
              currentUserName={currentUser.name}
              currentUserRole={currentUser.role}
              currentUserDept={currentUser.department || null}
            />
          </div>
        ) : (
          <div style={{ maxWidth: '720px', margin: '4rem auto', padding: '2.5rem', backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 8px 30px rgba(0,0,0,0.04)', textAlign: 'center' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '0.75rem' }}>🎙️</div>
            <span style={{ backgroundColor: '#ecfdf5', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Live Virtual Classroom Lobby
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
                  👑 Host Notice: No Live Session Scheduled Yet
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
                <span style={{ fontSize: '1.2rem', marginRight: '0.5rem' }}>📅</span>
                The live session date will be announced shortly. You will receive an official notification and email invite once the classroom opens.
              </div>
            )}

            {(hasSupplementaryMaterials || hasAssessments) && (
              <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('MATERIALS')}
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
                  View Supplementary Handouts &amp; Assessments →
                </button>
              </div>
            )}
          </div>
        )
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
