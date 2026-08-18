import Link from 'next/link'

import { ProgressMeter } from '@/components/progress-meter'
import { requireUser } from '@/modules/auth/authorization'
import { getCourseCatalog } from '@/modules/courses/repository'

export default async function CoursesPage() {
  const user = await requireUser()
  const courses = await getCourseCatalog(user.id)

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Courses</p>
          <h2>Course Catalog</h2>
        </div>
        <p className="header-copy">
          Open active assigned training, track progress, and continue lessons before the completion window closes.
        </p>
      </header>

      {courses.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Courses</p>
          <h3>No courses available</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
            There are no active assigned courses at this time. Completed and overdue records remain available to administrators for reporting.
          </p>
        </section>
      ) : (
        <section className="course-grid">
          {courses.map((course) => (
            <Link key={course.code} href={`/courses/${encodeURIComponent(course.code)}`} className="course-card course-catalog-card">
              <div className="course-topline">
                <span className="course-code">{course.code}</span>
                <span className="status-pill" data-tone={course.statusTone}>
                  {course.statusLabel}
                </span>
              </div>

              <div className="course-card-body">
                <h3>{course.title}</h3>
                <p>{course.summary}</p>
              </div>

              <div className="progress-block">
                <div className="progress-copy-row">
                  <span>{course.progressLabel}</span>
                  <span>{course.durationLabel}</span>
                </div>
                <ProgressMeter value={course.progressPercent} label={`${course.title} progress`} />
              </div>

              <footer className="course-card-footer">
                <span>{course.moduleCount} module{course.moduleCount !== 1 ? 's' : ''}</span>
                <span>{course.lessonCount} lesson{course.lessonCount !== 1 ? 's' : ''}</span>
                {course.category && <span>{course.category}</span>}
              </footer>
            </Link>
          ))}
        </section>
      )}
    </div>
  )
}
