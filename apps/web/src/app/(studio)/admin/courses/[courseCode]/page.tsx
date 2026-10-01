import { notFound } from 'next/navigation'
import Link from 'next/link'

import { requireRole } from '@/modules/auth/authorization'
import { getCourseByCode, getModulesForCourse, getLessonsForModule, getAssessmentsForCourse, getAssignedUsersForCourse } from '@/modules/courses/repository'
import { updateCourseAction, createModuleAction, createLessonAction, updateCourseSettingsAction, createPrePostTestAction, assignCourseToUserAction, bulkAssignCoursesAction } from '@/modules/admin/actions'
import { getAllUsers } from '@/modules/users/repository'
import { QuizBuilderClient } from './quiz-builder-client'
import { PPTUploadClient } from './ppt-upload-client'
import { LessonItemEditor } from './lesson-item-editor'
import { AddContentClient } from './add-content-client'
import { CurriculumSidebarClient } from './curriculum-sidebar-client'
import { CurriculumOverviewClient } from './curriculum-overview-client'
import { AssignedLearnersClient } from './assigned-learners-client'
import { CourseAdminActions } from '../course-admin-actions'
import { getTrainingSessionsForCourse, getSessionAccessRequestsForCourse } from '@/modules/live-training/repository'
import { LiveClassesClient } from './live-classes-client'

type Props = {
  params: Promise<{ courseCode: string }>
}

function lessonTypeIcon(lessonType: string) {
  switch (lessonType) {
    case 'READING':
      return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
    case 'SLIDE_DECK':
      return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
    case 'DOCUMENT':
      return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
    default:
      return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
  }
}

export default async function AdminCourseStudioPage({ params }: Props) {
  const { courseCode } = await params
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const decodedCode = decodeURIComponent(courseCode || '')
  let course = await getCourseByCode(decodedCode)
  if (!course && decodedCode !== courseCode) {
    course = await getCourseByCode(courseCode)
  }
  if (!course) notFound()

  const [allUsers, assignedLearners, modules, assessments, liveSessions, accessRequests] = await Promise.all([
    getAllUsers(),
    getAssignedUsersForCourse(course.id),
    getModulesForCourse(course.id),
    getAssessmentsForCourse(course.id),
    getTrainingSessionsForCourse(course.id),
    getSessionAccessRequestsForCourse(course.id),
  ])

  const canEdit = user.role === 'ADMIN' || course.createdById === user.id

  const modulesWithLessons = await Promise.all(
    modules.map(async (mod) => {
      const lessons = await getLessonsForModule(mod.id)
      return { ...mod, lessons }
    })
  )

  // Fetch assessments for pre/post-test display
  const preTest = assessments.find(a => a.stage === 'PRE_TEST')
  const postTest = assessments.find(a => a.stage === 'POST_TEST')

  const isPublished = course.status === 'PUBLISHED'
  const isMandatory = (course as Record<string, unknown>).isMandatory as boolean ?? false
  const visibility = ((course as Record<string, unknown>).visibility as string) ?? 'PRIVATE'
  const defaultDeadlineDays = (course as Record<string, unknown>).defaultDeadlineDays as number | null ?? null
  const certificateExpiryDays = (course as Record<string, unknown>).certificateExpiryDays as number | null ?? null

  const isLiveCourse =
    liveSessions.length > 0 ||
    course.category?.toLowerCase().includes('live') ||
    course.category?.toLowerCase().includes('webinar') ||
    course.category?.toLowerCase().includes('masterclass') ||
    course.title.toLowerCase().includes('interactive') ||
    course.title.toLowerCase().includes('live') ||
    course.title.toLowerCase().includes('webinar') ||
    course.title.toLowerCase().includes('masterclass')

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
            <span className="premium-course-code">{course.code}</span>
            <h1 style={{ fontSize: '1.1rem' }}>{course.title}</h1>
            <span className={`premium-status-badge ${isPublished ? 'published' : 'draft'}`} style={{ marginLeft: '0.5rem', transform: 'scale(0.85)', transformOrigin: 'left center' }}>
              <span className={`dot ${isPublished ? 'pulse-dot' : ''}`}></span>
              {course.status}
            </span>
          </div>
        </div>
        <div className="premium-nav-right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <CourseAdminActions courseId={course.id} courseCode={course.code} status={course.status} />
          <Link href={`/courses/${course.code}?preview=true`} className="premium-action-btn" target="_blank">
            👁️ Preview Player &amp; Classroom
          </Link>
        </div>
      </header>

      <div className="premium-studio-body" style={{ display: 'flex', overflow: 'hidden' }}>
        
        {/* Left Panel: Curriculum Outline */}
        <CurriculumSidebarClient
          courseId={course.id}
          modules={modulesWithLessons}
          canEdit={canEdit}
          isLiveCourse={isLiveCourse}
          liveSessionsCount={liveSessions.length}
        />

        {/* Main Content Area: Editor */}
        <main className="premium-editor-main">
          <div className="editor-content-wrapper">
            
            {!canEdit && (
              <div style={{ background: '#fefce8', border: '1px solid #fef08a', padding: '1rem 1.25rem', borderRadius: '10px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#854d0e', fontSize: '0.9rem' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <span><strong>Read-Only Mode:</strong> This course was created by another author. As a Course Creator, you can view the curriculum, but only the original author or a System Administrator can modify this course.</span>
              </div>
            )}

            {/* ── LIVE INTERACTIVE COURSE HERO BANNER ── */}
            {isLiveCourse && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #064e3b 0%, #022c22 100%)',
                  color: '#ffffff',
                  padding: '1.5rem 1.75rem',
                  borderRadius: '16px',
                  marginBottom: '1.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  border: '1px solid #059669',
                  boxShadow: '0 8px 24px rgba(6, 78, 59, 0.25)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.3rem' }}>🎙️</span>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        background: '#10b981',
                        color: '#022c22',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '4px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Live Interactive Masterclass Mode
                    </span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        background: 'rgba(255,255,255,0.15)',
                        color: '#e2e8f0',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '4px',
                        fontWeight: 600,
                      }}
                    >
                      {liveSessions.length > 0 ? `${liveSessions.length} Session(s) Scheduled` : 'No Session Attached Yet'}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: '#ffffff' }}>
                    {course.title}
                  </h2>
                  <p style={{ margin: '0.35rem 0 0', color: '#a7f3d0', fontSize: '0.88rem', maxWidth: '640px', lineHeight: 1.5 }}>
                    This training is delivered as an interactive virtual masterclass. Virtual classroom launch controls, attendance PIN codes, and attendee RSVPs are managed in the Live Command Center below.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Link
                    href={`/courses/${course.code}?preview=true`}
                    target="_blank"
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#064e3b',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      padding: '0.65rem 1.25rem',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    }}
                  >
                    👁️ Test Live Player &amp; Classroom ↗
                  </Link>
                </div>
              </div>
            )}

            {/* ── ELEVATED LIVE SESSIONS COMMAND CENTER (FOR LIVE COURSES) ── */}
            {isLiveCourse && (
              <LiveClassesClient
                courseId={course.id}
                courseCode={course.code}
                courseTitle={course.title}
                canEdit={canEdit}
                sessions={liveSessions}
                accessRequests={accessRequests}
                allStaff={allUsers}
              />
            )}
            
            {/* ── Course Information ── */}
            <div className="premium-editor-section">
              <div className="section-header-block">
                <h2>Course Information</h2>
                <p>Update the metadata that trainees will see before they enroll.</p>
              </div>
              
              <form action={updateCourseAction.bind(null, course.id)} className="premium-glass-form">
                <div className="form-grid-2">
                  <div className="premium-input-wrap">
                    <label>Course Title</label>
                    <input name="title" defaultValue={course.title} required />
                  </div>
                  <div className="premium-input-wrap">
                    <label>Category</label>
                    <input name="category" defaultValue={course.category ?? ''} />
                  </div>
                </div>
                <div className="premium-input-wrap">
                  <label>Description</label>
                  <textarea name="description" rows={3} defaultValue={course.description}></textarea>
                </div>
                <div className="form-submit-row">
                  <button type="submit" className="premium-btn-primary">Save Metadata</button>
                </div>
              </form>
            </div>

            {/* ── Training Settings ── */}
            <div className="premium-editor-section">
              <div className="section-header-block">
                <h2>Training Settings</h2>
                <p>Configure mandatory status, visibility, and expiration policies for this course.</p>
              </div>

              <form action={updateCourseSettingsAction.bind(null, course.id)} className="premium-glass-form">
                <div className="settings-toggle-row">
                  <label className="toggle-label" htmlFor="isMandatory">
                    <div className="toggle-info">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                      <div>
                        <strong>Mandatory Training</strong>
                        <p>Staff must complete this course within the deadline period</p>
                      </div>
                    </div>
                    <input type="checkbox" id="isMandatory" name="isMandatory" defaultChecked={isMandatory} className="toggle-checkbox" />
                    <span className="toggle-switch"></span>
                  </label>
                </div>

                <div className="settings-toggle-row" style={{ marginTop: '1rem' }}>
                  <div className="toggle-info" style={{ marginBottom: '0.75rem' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
                    <div>
                      <strong>Course Visibility</strong>
                      <p>Control who can see this course in the catalogue</p>
                    </div>
                  </div>
                  <div className="visibility-radio-group">
                    <label className={`visibility-option ${visibility === 'PUBLIC' ? 'active' : ''}`}>
                      <input type="radio" name="visibility" value="PUBLIC" defaultChecked={visibility === 'PUBLIC'} />
                      <div className="visibility-card">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        <strong>Public</strong>
                        <p>All staff can see and self-enroll</p>
                      </div>
                    </label>
                    <label className={`visibility-option ${visibility === 'PRIVATE' ? 'active' : ''}`}>
                      <input type="radio" name="visibility" value="PRIVATE" defaultChecked={visibility === 'PRIVATE'} />
                      <div className="visibility-card">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        <strong>Private (Assigned Only)</strong>
                        <p>Restricted strictly to assigned officers</p>
                      </div>
                    </label>
                  </div>

                  {visibility === 'PUBLIC' && (
                    <div style={{ marginTop: '0.85rem', padding: '0.85rem 1rem', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fef3c7', fontSize: '0.85rem', color: '#92400e', display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                      <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>⚠️</span>
                      <div style={{ lineHeight: 1.45 }}>
                        <strong>Open Access Notice:</strong> This course is currently <strong>Public</strong>. All NAFDAC officers can view lessons and take assessments in the open Course Catalogue without prior assignment. If this training is an SOP or restricted curriculum, change this setting to <strong>Private</strong>.
                      </div>
                    </div>
                  )}

                  {visibility === 'PRIVATE' && (
                    <div style={{ marginTop: '0.85rem', padding: '0.85rem 1rem', borderRadius: '8px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '0.85rem', color: '#166534', display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                      <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>🔒</span>
                      <div style={{ lineHeight: 1.45 }}>
                        <strong>Restricted Access Active:</strong> This course is <strong>Private</strong>. Only officers explicitly assigned by an administrator or supervisor can access this course. Unassigned staff cannot open or view this curriculum.
                      </div>
                    </div>
                  )}
                </div>

                <div className="premium-input-wrap" style={{ marginTop: '1.5rem' }}>
                  <label>Course Learning Objectives</label>
                  <textarea
                    name="objectives"
                    rows={4}
                    defaultValue={(course.objectives || []).join('\n')}
                    placeholder="Enter each objective on a new line, e.g.:&#10;Understand NAFDAC QMS compliance protocols&#10;Master fire prevention and emergency response procedures&#10;Pass the final post-test assessment to earn certification"
                  />
                  <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>Enter one objective per line. These will be highlighted on the Course Preview page.</small>
                </div>

                <div className="form-grid-2" style={{ marginTop: '1.5rem' }}>
                  <div className="premium-input-wrap">
                    <label>Default Deadline (days from assignment)</label>
                    <input name="defaultDeadlineDays" type="number" min="1" defaultValue={defaultDeadlineDays ?? ''} placeholder="e.g. 30" />
                    <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>Auto-sets due date when course is assigned</small>
                  </div>
                  <div className="premium-input-wrap">
                    <label>Certificate Validity (days)</label>
                    <input name="certificateExpiryDays" type="number" min="1" defaultValue={certificateExpiryDays ?? ''} placeholder="e.g. 365" />
                    <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>Leave blank for non-expiring certificates</small>
                  </div>
                </div>

                <div className="form-submit-row">
                  <button type="submit" className="premium-btn-primary">Save Settings</button>
                </div>
              </form>
            </div>

            {/* ── Department Enrollment ── */}
            <div className="premium-editor-section">
              <div className="section-header-block">
                <h2>Bulk Assignment</h2>
                <p>Assign this course to all staff in a specific department.</p>
              </div>

              <form action={bulkAssignCoursesAction} className="premium-glass-form">
                <input type="hidden" name="courseId" value={course.id} />
                <div className="form-grid-2">
                  <div className="premium-input-wrap">
                    <label>Department</label>
                    <select name="department" required>
                      <option value="">Select a department...</option>
                      <option value="ALL">All Departments</option>
                      <option value="Pharmacovigilance">Pharmacovigilance</option>
                      <option value="Quality Assurance">Quality Assurance</option>
                      <option value="Laboratory Services">Laboratory Services</option>
                      <option value="Registration & Regulatory Affairs">Registration & Regulatory Affairs</option>
                      <option value="Food Safety">Food Safety</option>
                      <option value="ICT">ICT</option>
                    </select>
                  </div>
                  <div className="premium-input-wrap">
                    <label>Due In (Days)</label>
                    <input name="dueInDays" type="number" min="1" defaultValue={defaultDeadlineDays ?? 30} placeholder="e.g. 30" />
                  </div>
                </div>
                
                <div className="settings-toggle-row" style={{ paddingTop: '0' }}>
                  <label className="toggle-label" htmlFor="bulkMandatory">
                    <div className="toggle-info">
                      <div>
                        <strong>Make Mandatory</strong>
                        <p>Require staff to complete this assignment</p>
                      </div>
                    </div>
                    <input type="checkbox" id="bulkMandatory" name="mandatory" defaultChecked={isMandatory} className="toggle-checkbox" />
                    <span className="toggle-switch"></span>
                  </label>
                </div>

                <div className="form-submit-row">
                  <button type="submit" className="premium-btn-primary" style={{ background: 'linear-gradient(135deg, #059669, #047857)' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                    Assign to Department
                  </button>
                </div>
              </form>

              <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '2.5rem 0 1.5rem 0' }} />

              <div className="section-header-block">
                <h2>Specific User Assignment</h2>
                <p>Assign this course to an individual learner.</p>
              </div>

              <form action={assignCourseToUserAction} className="premium-glass-form">
                <input type="hidden" name="courseId" value={course.id} />
                <div className="form-grid-2">
                  <div className="premium-input-wrap">
                    <label>Select User</label>
                    <select name="userId" required>
                      <option value="">Select a user...</option>
                      {allUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                    </select>
                  </div>
                  <div className="premium-input-wrap">
                    <label>Due In (Days)</label>
                    <input name="dueInDays" type="number" min="1" defaultValue={defaultDeadlineDays ?? 30} placeholder="e.g. 30" />
                  </div>
                </div>

                <div className="settings-toggle-row" style={{ paddingTop: '0' }}>
                  <label className="toggle-label" htmlFor="userMandatory">
                    <div className="toggle-info">
                      <div>
                        <strong>Make Mandatory</strong>
                        <p>Require staff to complete this assignment</p>
                      </div>
                    </div>
                    <input type="checkbox" id="userMandatory" name="mandatory" defaultChecked={isMandatory} className="toggle-checkbox" />
                    <span className="toggle-switch"></span>
                  </label>
                </div>

                <div className="form-submit-row">
                  <button type="submit" className="premium-btn-primary" style={{ background: 'linear-gradient(135deg, #0284c7, #0369a1)' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '0.5rem' }}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    Assign to User
                  </button>
                </div>
              </form>
            </div>

            {/* ── Enrolled & Assigned Learners Roster ── */}
            <AssignedLearnersClient
              courseId={course.id}
              courseCode={course.code}
              courseTitle={course.title}
              learners={assignedLearners}
              canEdit={canEdit}
            />

            {/* ── Supplementary Materials Section Indicator for Live Courses ── */}
            {isLiveCourse && (
              <div style={{
                margin: '2.5rem 0 1rem',
                padding: '1.1rem 1.4rem',
                background: '#f8fafc',
                borderRadius: '12px',
                border: '1.5px solid #cbd5e1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}>
                <div>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ fontSize: '1.1rem' }}>📚</span> Supplementary Handouts, Slides &amp; Assessments
                  </div>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
                    Optional for Live Webinars. Trainees primarily participate in the live virtual classroom above. You can optionally add lecture slide decks, handouts, or certification exams below.
                  </p>
                </div>
              </div>
            )}

            {/* ── Pre-Test & Post-Test ── */}
            <div className="premium-editor-section">
              <div className="section-header-block">
                <h2>{isLiveCourse ? 'Optional Certification Assessments' : 'Training Pipeline'}</h2>
                <p>{isLiveCourse ? 'Configure optional diagnostic pre-tests or certification post-tests to evaluate comprehension after the live masterclass.' : 'Configure the Pre-Test → Training → Post-Test flow. Learners must complete the pre-test before accessing training content, and pass the post-test to earn a certificate.'}</p>
              </div>

              <div className="pipeline-visual">
                <div className={`pipeline-step ${preTest ? 'configured' : 'empty'}`}>
                  <div className="pipeline-number">1</div>
                  <span>Pre-Test</span>
                </div>
                <div className="pipeline-connector"></div>
                <div className="pipeline-step configured">
                  <div className="pipeline-number">2</div>
                  <span>Training</span>
                </div>
                <div className="pipeline-connector"></div>
                <div className={`pipeline-step ${postTest ? 'configured' : 'empty'}`}>
                  <div className="pipeline-number">3</div>
                  <span>Post-Test</span>
                </div>
                <div className="pipeline-connector"></div>
                <a
                  href="/verify/sample"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none', color: 'inherit' }}
                  title="Click to preview official certificate template"
                >
                  <div className="pipeline-step configured" style={{ cursor: 'pointer' }}>
                    <div className="pipeline-number">🎓</div>
                    <span>Certificate ↗</span>
                  </div>
                </a>
              </div>

              <div className="quiz-builders-container">
                <QuizBuilderClient
                  courseId={course.id}
                  stage="PRE_TEST"
                  existingTitle={preTest?.title}
                  existingPassScore={preTest?.passScore}
                  existingInstructions={preTest?.instructions}
                  existingMaxAttempts={preTest?.maxAttempts}
                  existingQuestions={preTest?.questions?.map(q => ({
                    questionText: q.questionText,
                    options: Array.isArray(q.answerOptions) ? q.answerOptions as string[] : [],
                    correctAnswer: q.correctAnswer || '',
                  }))}
                  existingQuestionCount={preTest?.questions?.length}
                  createAction={createPrePostTestAction}
                />
                
                {modulesWithLessons.length > 0 ? (
                  modulesWithLessons.map((mod, modIdx) => {
                    const modQuiz = assessments.find(a => a.stage === 'MODULE_QUIZ' && a.moduleId === mod.id)
                    return (
                      <QuizBuilderClient
                        key={mod.id}
                        courseId={course.id}
                        stage="MODULE_QUIZ"
                        moduleId={mod.id}
                        moduleTitle={`Module ${modIdx + 1}: ${mod.title}`}
                        existingTitle={modQuiz?.title}
                        existingPassScore={modQuiz?.passScore}
                        existingInstructions={modQuiz?.instructions}
                        existingMaxAttempts={modQuiz?.maxAttempts}
                        existingQuestions={modQuiz?.questions?.map(q => ({
                          questionText: q.questionText,
                          options: Array.isArray(q.answerOptions) ? q.answerOptions as string[] : [],
                          correctAnswer: q.correctAnswer || '',
                        }))}
                        existingQuestionCount={modQuiz?.questions?.length}
                        createAction={createPrePostTestAction}
                      />
                    )
                  })
                ) : (
                  <QuizBuilderClient
                    courseId={course.id}
                    stage="MODULE_QUIZ"
                    existingTitle={assessments.find(a => a.stage === 'MODULE_QUIZ')?.title}
                    existingQuestionCount={assessments.find(a => a.stage === 'MODULE_QUIZ')?.questions?.length}
                    createAction={createPrePostTestAction}
                  />
                )}

                <QuizBuilderClient
                  courseId={course.id}
                  stage="POST_TEST"
                  existingTitle={postTest?.title}
                  existingPassScore={postTest?.passScore}
                  existingInstructions={postTest?.instructions}
                  existingMaxAttempts={postTest?.maxAttempts}
                  existingQuestions={postTest?.questions?.map(q => ({
                    questionText: q.questionText,
                    options: Array.isArray(q.answerOptions) ? q.answerOptions as string[] : [],
                    correctAnswer: q.correctAnswer || '',
                  }))}
                  existingQuestionCount={postTest?.questions?.length}
                  createAction={createPrePostTestAction}
                />
              </div>
            </div>

            {/* ── Live Classes & Webinars (Standard Course Fallback Position) ── */}
            {!isLiveCourse && (
              <LiveClassesClient
                courseId={course.id}
                courseCode={course.code}
                courseTitle={course.title}
                canEdit={canEdit}
                sessions={liveSessions}
                accessRequests={accessRequests}
                allStaff={allUsers}
              />
            )}

            {/* ── Curriculum Structure & Content Inspector ── */}
            <CurriculumOverviewClient
              courseId={course.id}
              modules={modulesWithLessons}
              canEdit={canEdit}
            />

            {/* ── Add Content ── */}
            <AddContentClient courseId={course.id} modules={modulesWithLessons} />

          </div>
        </main>
      </div>
    </div>
  )
}
