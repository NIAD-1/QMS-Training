import { requireRole } from '@/modules/auth/authorization'
import Link from 'next/link'
import { createCourseAction } from '@/modules/admin/actions'

export default async function CreateCoursePage() {
  await requireRole(['ADMIN', 'SUPERVISOR'])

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
              <p>Set up the base details and the first lesson for your new course.</p>
            </div>
            
            <form action={createCourseAction} className="premium-glass-form">
              
              <div style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid #eaeaea' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a' }}>Step 1: Course Identity</h3>
                <div className="form-grid-2">
                  <div className="premium-input-wrap">
                    <label>Course Code</label>
                    <input name="code" required placeholder="e.g. QMS-101" style={{ textTransform: 'uppercase' }} />
                  </div>
                  <div className="premium-input-wrap">
                    <label>Category</label>
                    <input name="category" placeholder="Quality Management" />
                  </div>
                </div>
                <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
                  <label>Course Title</label>
                  <input name="title" required placeholder="Regulatory Affairs SOP Training" />
                </div>
                <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
                  <label>Description</label>
                  <textarea name="description" required rows={3} placeholder="Explain the course objective..."></textarea>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a' }}>Step 2: Initial Content</h3>
                
                <div className="form-grid-2">
                  <div className="premium-input-wrap">
                    <label>First Module Title</label>
                    <input name="initialModuleTitle" placeholder="Course Introduction" />
                  </div>
                  <div className="premium-input-wrap">
                    <label>First Lesson Title</label>
                    <input name="initialLessonTitle" placeholder="Introduction & Objectives" />
                  </div>
                </div>

                <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
                  <label>Content Format</label>
                  <select name="initialLessonType">
                    <option value="READING">Reading text section</option>
                    <option value="VIDEO">Microsoft Stream video</option>
                    <option value="SLIDE_DECK">PowerPoint or SharePoint deck</option>
                    <option value="DOCUMENT">Reference document link</option>
                  </select>
                </div>

                <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
                  <label>Reading Content (If applicable)</label>
                  <textarea name="initialLessonBody" rows={4} placeholder="Paste the reading content here..."></textarea>
                </div>

                <div className="form-grid-2" style={{ marginTop: '1.25rem' }}>
                  <div className="premium-input-wrap">
                    <label>Media / Document URL</label>
                    <input name="initialStreamEmbedUrl" placeholder="Paste embed or link URL..." />
                  </div>
                  <div className="premium-input-wrap">
                    <label>Duration (Minutes)</label>
                    <input name="initialDurationMinutes" type="number" min="0" placeholder="15" />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="premium-btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.05rem' }}>
                  Create Course Draft
                </button>
              </div>

            </form>
          </div>
        </main>
      </div>
    </div>
  )
}
