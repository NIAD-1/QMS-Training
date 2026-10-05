import Link from 'next/link'

import { ProgressMeter } from '@/components/progress-meter'
import { requireUser } from '@/modules/auth/authorization'
import { getCourseCatalog } from '@/modules/courses/repository'

export default async function CoursesPage() {
  const user = await requireUser()
  const courses = await getCourseCatalog(user.id)

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1.25rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <header style={{ marginBottom: '2rem' }}>
        <Link 
          href="/dashboard" 
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#0f5132', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', marginBottom: '1rem' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Back to Executive Dashboard
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <span style={{ backgroundColor: '#eaf5ee', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            NAFDAC Training Portal
          </span>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Official Agency Curriculum
          </span>
        </div>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem', letterSpacing: '-0.02em' }}>
          Assigned Course Catalog
        </h1>
        <p style={{ margin: 0, fontSize: '0.95rem', color: '#64748b', maxWidth: '44rem', lineHeight: 1.5 }}>
          Access your active assigned curriculum courses, track completion percentages, and review standard operating procedure modules.
        </p>
      </header>

      {courses.length === 0 ? (
        <section style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: '#f8fafc', borderRadius: '14px', border: '1px dashed #cbd5e1' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>No Courses Assigned</p>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.5rem 0' }}>No active training assignments</h3>
          <p style={{ color: '#64748b', maxWidth: '32rem', margin: '0 auto', fontSize: '0.92rem' }}>
            There are no active assigned courses at this time. Completed and overdue records remain available to administrators for reporting.
          </p>
        </section>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {courses.map((course) => (
            <Link 
              key={course.code} 
              href={`/courses/${encodeURIComponent(course.code)}`} 
              style={{
                display: 'flex',
                flexDirection: 'column',
                textDecoration: 'none',
                color: 'inherit',
                padding: '1.5rem',
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                transition: 'border-color 0.2s, box-shadow 0.2s',
                gap: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f5132', backgroundColor: '#eaf5ee', padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                  {course.code}
                </span>
                <span className="status-pill" data-tone={course.statusTone}>
                  {course.statusLabel}
                </span>
              </div>

              <div>
                <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>
                  {course.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b', lineHeight: 1.45 }}>
                  {course.summary}
                </p>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
                  <span>{course.progressLabel}</span>
                  <span>{course.durationLabel}</span>
                </div>
                <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${course.progressPercent}%`, height: '100%', backgroundColor: '#0f5132', borderRadius: '999px' }} />
                </div>
              </div>

              <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: '0.85rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <span>{course.moduleCount} modules</span>
                  <span>•</span>
                  <span>{course.lessonCount} lessons</span>
                </div>
                {course.category && (
                  <span style={{ fontWeight: 600, color: '#0f5132' }}>{course.category}</span>
                )}
              </footer>

              {(() => {
                const isCompleted = course.statusTone === 'success' || course.progressPercent === 100
                return (
                  <div 
                    style={{ 
                      marginTop: '0.25rem', 
                      padding: '0.65rem 1rem', 
                      borderRadius: '8px', 
                      backgroundColor: isCompleted ? '#f0fdf4' : '#0f5132', 
                      color: isCompleted ? '#0f5132' : '#ffffff', 
                      fontWeight: 800, 
                      fontSize: '0.88rem', 
                      textAlign: 'center',
                      border: isCompleted ? '1px solid #86efac' : 'none'
                    }}
                  >
                    {isCompleted ? 'Review Course' : course.progressPercent > 0 ? 'Resume Training' : 'Start Course'}
                  </div>
                )
              })()}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
