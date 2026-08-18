import Link from 'next/link'
import { requireRole } from '@/modules/auth/authorization'
import { getAllCourses } from '@/modules/courses/repository'
import { CourseAdminActions } from './course-admin-actions'

export default async function AdminCoursesPage() {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  const courses = await getAllCourses()

  return (
    <div className="premium-studio-layout">
      {/* Top Navbar */}
      <header className="premium-studio-navbar">
        <div className="premium-nav-left">
          <Link href="/dashboard" className="premium-back-link">
            <div className="icon-circle">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            </div>
            <span>Dashboard</span>
          </Link>
          <div className="premium-nav-divider"></div>
          <div className="premium-title-block">
            <div className="studio-logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
            </div>
            <h1>Course Studio</h1>
          </div>
        </div>
        <div className="premium-nav-right">
          <Link href="/admin/courses/new" className="premium-btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            New Course
          </Link>
        </div>
      </header>

      <div className="premium-studio-body">
        <div className="premium-bg-glow"></div>
        <main className="premium-main-container">
          <div className="premium-header-section">
            <div className="header-text-content">
              <h2>Your Learning Portfolio</h2>
              <p>Design, manage, and publish high-impact training experiences.</p>
            </div>
            <div className="header-stats">
              <div className="stat-pill">
                <strong>{courses.length}</strong> Total Courses
              </div>
              <div className="stat-pill">
                <strong>{courses.filter(c => c.status === 'PUBLISHED').length}</strong> Published
              </div>
            </div>
          </div>

          {courses.length === 0 ? (
            <div className="premium-empty-state">
              <div className="empty-icon-wrapper">
                 <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
              </div>
              <h3>No courses created yet</h3>
              <p>Start building your first training module to engage your workforce.</p>
              <Link href="/admin/courses/new" className="premium-btn-primary pulse-btn">Create Your First Course</Link>
            </div>
          ) : (
            <div className="premium-course-grid">
              {courses.map((course) => {
                const isPublished = course.status === 'PUBLISHED'
                const isOwner = course.createdById === user.id
                const canEdit = user.role === 'ADMIN' || isOwner

                return (
                  <article key={course.id} className="premium-course-card">
                    <div className="card-top-accent" data-status={course.status}></div>
                    <div className="card-content">
                      <div className="card-header-row">
                        <span className="premium-course-code">{course.code}</span>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          {isOwner && (
                            <span style={{ background: '#dbeafe', color: '#1e40af', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                              Your Course
                            </span>
                          )}
                          {!isOwner && user.role !== 'ADMIN' && (
                            <span style={{ background: '#f1f5f9', color: '#64748b', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                              View Only
                            </span>
                          )}
                          <span className={`premium-status-badge ${isPublished ? 'published' : 'draft'}`}>
                            {isPublished ? (
                               <><span className="dot pulse-dot"></span> Published</>
                            ) : (
                               <><span className="dot"></span> Draft</>
                            )}
                          </span>
                        </div>
                      </div>
                      
                      <div className="card-title-area">
                        <h3>{course.title}</h3>
                        <p>{course.description || "No description provided."}</p>
                      </div>
                    </div>

                    <div className="card-actions-footer">
                      <Link href={`/admin/courses/${course.code}`} className="premium-action-btn edit-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                        {canEdit ? 'Studio Editor' : 'View Curriculum'}
                      </Link>
                      
                      <div className="card-admin-actions">
                        <CourseAdminActions courseId={course.id} courseCode={course.code} status={course.status} />
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
