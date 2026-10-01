import { requireRole } from '@/modules/auth/authorization'
import { getAllUsers } from '@/modules/users/repository'
import Link from 'next/link'
import { CreateCourseFormClient } from './create-course-form-client'

export default async function CreateCoursePage() {
  await requireRole(['ADMIN', 'SUPERVISOR'])
  const allUsers = await getAllUsers()

  return (
    <div className="premium-studio-layout" style={{ backgroundColor: '#f8fafc' }}>
      {/* Top Navbar */}
      <header className="premium-studio-navbar">
        <div className="premium-nav-left">
          <Link href="/admin/courses" className="premium-back-link">
            <div className="icon-circle">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            </div>
            <span>Studio</span>
          </Link>
          <div className="premium-nav-divider"></div>
          <div className="premium-title-block">
            <h1>Create New Course</h1>
          </div>
        </div>
      </header>

      <div className="premium-studio-body">
        <main className="premium-editor-main" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="premium-editor-section">
            <div className="section-header-block">
              <h2>Course Initialization</h2>
              <p>Set up the base details, first lesson, and optional scheduled live interactive sessions for your new course.</p>
            </div>
            
            <CreateCourseFormClient allStaff={allUsers} />
          </div>
        </main>
      </div>
    </div>
  )
}

