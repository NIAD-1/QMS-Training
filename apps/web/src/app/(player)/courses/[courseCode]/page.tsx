import Link from 'next/link'
import Image from 'next/image'

import { CourseReaderClient } from './course-reader-client'
import { LiveCoursePlayerClient } from './live-course-player-client'
import { requireUser } from '@/modules/auth/authorization'
import { getCourseDetail } from '@/modules/courses/repository'
import { getTrainingSessionsForCourse, getTrainingSessionWithDetails } from '@/modules/live-training/repository'

type Props = {
  params: Promise<{ courseCode: string }>
  searchParams?: Promise<{ preview?: string }>
}

export default async function CoursePlayerPage({ params, searchParams }: Props) {
  const { courseCode } = await params
  const resolvedSearchParams = searchParams ? await searchParams : undefined
  const user = await requireUser()
  const course = await getCourseDetail(courseCode, user.id)

  const isPrivileged = user.role === 'ADMIN' || user.role === 'SUPERVISOR'
  const isPreviewMode = resolvedSearchParams?.preview === 'true' || (isPrivileged && resolvedSearchParams?.preview !== 'false')

  if (!course) {
    return (
      <main style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        backgroundColor: '#f4f6f8',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{
          maxWidth: '520px',
          width: '100%',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '2.5rem',
          textAlign: 'center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
          border: '1px solid #e2e8f0'
        }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={72} height={72} style={{ margin: '0 auto 1.25rem' }} priority />
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f5132', marginBottom: '0.6rem' }}>
            Curriculum Module Not Found
          </h2>
          <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            Course code <strong style={{ color: '#0f172a' }}>{courseCode}</strong> is not published or could not be found in your assigned curriculum.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <Link
              href="/dashboard"
              style={{
                display: 'inline-block',
                padding: '0.85rem 1.5rem',
                backgroundColor: '#0f5132',
                color: '#ffffff',
                borderRadius: '8px',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.95rem'
              }}
            >
              Return to Academy Dashboard →
            </Link>
            <Link
              href="/dashboard/catalogue"
              style={{
                display: 'inline-block',
                padding: '0.85rem 1.5rem',
                backgroundColor: '#f1f5f9',
                color: '#334155',
                borderRadius: '8px',
                fontWeight: 600,
                textDecoration: 'none',
                fontSize: '0.95rem'
              }}
            >
              Browse Course Catalogue
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const liveSessions = await getTrainingSessionsForCourse(course.id)
  const isLiveCourse =
    liveSessions.length > 0 ||
    course.category?.toLowerCase().includes('live') ||
    course.category?.toLowerCase().includes('webinar') ||
    course.category?.toLowerCase().includes('masterclass') ||
    course.title.toLowerCase().includes('interactive') ||
    course.title.toLowerCase().includes('live') ||
    course.title.toLowerCase().includes('webinar') ||
    course.title.toLowerCase().includes('masterclass')

  let activeLiveSession = null
  if (liveSessions.length > 0) {
    activeLiveSession = await getTrainingSessionWithDetails(liveSessions[0].id, user.id)
  }

  if (isLiveCourse) {
    return (
      <div className="course-player-wrapper">
        <LiveCoursePlayerClient
          key={course.id}
          courseId={course.id}
          courseCode={course.code}
          courseTitle={course.title}
          courseDescription={course.description}
          courseCategory={course.category}
          courseObjectives={course.objectives || []}
          isMandatory={(course as any).isMandatory ?? false}
          defaultDeadlineDays={(course as any).defaultDeadlineDays ?? null}
          modules={course.modules}
          progress={course.progress}
          currentPhase={course.currentPhase}
          lastActiveLessonId={course.lastActiveLessonId ?? null}
          preTest={course.preTest}
          postTest={course.postTest}
          certificate={course.certificate}
          isPreviewMode={Boolean(isPreviewMode)}
          currentUser={{
            id: user.id,
            name: user.name,
            role: user.role,
            department: user.department || 'General',
          }}
          activeLiveSession={activeLiveSession}
          allLiveSessions={liveSessions}
        />
      </div>
    )
  }

  return (
    <div className="course-player-wrapper">
      <CourseReaderClient 
        key={course.id}
        courseId={course.id}
        courseCode={course.code}
        courseTitle={course.title}
        courseDescription={course.description}
        courseCategory={course.category}
        courseObjectives={course.objectives || []}
        isMandatory={(course as any).isMandatory ?? false}
        defaultDeadlineDays={(course as any).defaultDeadlineDays ?? null}
        modules={course.modules} 
        progress={course.progress}
        currentPhase={course.currentPhase}
        lastActiveLessonId={course.lastActiveLessonId ?? null}
        preTest={course.preTest}
        postTest={course.postTest}
        certificate={course.certificate}
        isPreviewMode={Boolean(isPreviewMode)}
        currentUser={{
          id: user.id,
          name: user.name,
          role: user.role,
          department: user.department || 'General',
        }}
      />
    </div>
  )
}
