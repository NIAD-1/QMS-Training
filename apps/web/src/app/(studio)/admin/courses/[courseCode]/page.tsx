import { notFound } from 'next/navigation'
import Link from 'next/link'

import { requireRole } from '@/modules/auth/authorization'
import { getCourseByCode, getModulesForCourse, getLessonsForModule, getAssessmentsForCourse } from '@/modules/courses/repository'
import { updateCourseAction, createModuleAction, createLessonAction, updateCourseSettingsAction, createPrePostTestAction, assignCourseToUserAction, bulkAssignCoursesAction } from '@/modules/admin/actions'
import { getAllUsers } from '@/modules/users/repository'
import { QuizBuilderClient } from './quiz-builder-client'
import { PPTUploadClient } from './ppt-upload-client'
import { LessonItemEditor } from './lesson-item-editor'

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

  const [course] = await Promise.all([
    getCourseByCode(courseCode),
  ])
  const allUsers = await getAllUsers()
  if (!course) notFound()

  const canEdit = user.role === 'ADMIN' || course.createdById === user.id

  const modules = await getModulesForCourse(course.id)
  const modulesWithLessons = await Promise.all(
    modules.map(async (mod) => {
      const lessons = await getLessonsForModule(mod.id)
      return { ...mod, lessons }
    })
  )

  // Fetch assessments for pre/post-test display
  const assessments = await getAssessmentsForCourse(course.id)
  const preTest = assessments.find(a => a.stage === 'PRE_TEST')
  const postTest = assessments.find(a => a.stage === 'POST_TEST')

  const isPublished = course.status === 'PUBLISHED'
  const isMandatory = (course as Record<string, unknown>).isMandatory as boolean ?? false
  const visibility = ((course as Record<string, unknown>).visibility as string) ?? 'PRIVATE'
  const defaultDeadlineDays = (course as Record<string, unknown>).defaultDeadlineDays as number | null ?? null
  const certificateExpiryDays = (course as Record<string, unknown>).certificateExpiryDays as number | null ?? null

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
        <div className="premium-nav-right">
          <Link href={`/courses/${course.code}`} className="premium-action-btn" target="_blank">
             Preview Player
          </Link>
        </div>
      </header>

      <div className="premium-studio-body" style={{ display: 'flex', overflow: 'hidden' }}>
        
        {/* Left Panel: Curriculum Outline */}
        <aside className="premium-sidebar-outline">
          <div className="sidebar-outline-header">
            <h3>Curriculum</h3>
            <p>Drag to reorder modules and lessons</p>
          </div>
          
          <div className="sidebar-outline-scroll">
            {modulesWithLessons.map((mod) => (
              <div key={mod.id} className="outline-module-card">
                <div className="outline-module-header">
                  <svg className="drag-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
                  <strong>{mod.title}</strong>
                </div>
                <div className="outline-lesson-list">
                  {mod.lessons.map(lesson => (
                    <LessonItemEditor
                      key={lesson.id}
                      courseId={course.id}
                      moduleId={mod.id}
                      lesson={lesson}
                    />
                  ))}
                  <div className="add-lesson-trigger">+ Add Lesson</div>
                </div>
              </div>
            ))}

            <form action={createModuleAction.bind(null, course.id)} className="add-module-form">
              <input name="title" required placeholder="New Module Title..." />
              <input type="hidden" name="sortOrder" value={modulesWithLessons.length} />
              <button type="submit" className="premium-btn-secondary">Add Module</button>
            </form>
          </div>
        </aside>

        {/* Main Content Area: Editor */}
        <main className="premium-editor-main">
          <div className="editor-content-wrapper">
            
            {!canEdit && (
              <div style={{ background: '#fefce8', border: '1px solid #fef08a', padding: '1rem 1.25rem', borderRadius: '10px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#854d0e', fontSize: '0.9rem' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <span><strong>Read-Only Mode:</strong> This course was created by another author. As a Course Creator, you can view the curriculum, but only the original author or a System Administrator can modify this course.</span>
              </div>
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
                        <strong>Private</strong>
                        <p>Only visible when assigned</p>
                      </div>
                    </label>
                  </div>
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

            {/* ── Pre-Test & Post-Test ── */}
            <div className="premium-editor-section">
              <div className="section-header-block">
                <h2>Training Pipeline</h2>
                <p>Configure the Pre-Test → Training → Post-Test flow. Learners must complete the pre-test before accessing training content, and pass the post-test to earn a certificate.</p>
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
                <div className="pipeline-step">
                  <div className="pipeline-number">🎓</div>
                  <span>Certificate</span>
                </div>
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

            {/* ── Add Content ── */}
            <div className="premium-editor-section">
              <div className="section-header-block">
                <h2>Add Content to Course</h2>
                <p>Choose a module and format to add reading materials, presentations, videos, or documents.</p>
              </div>
              
              <div className="premium-content-tiles">
                <details className="premium-tile-card text-tile">
                  <summary>
                    <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg></div>
                    <div className="tile-text">
                      <strong>Text & Reading</strong>
                      <p>Write or paste instructional text directly.</p>
                    </div>
                  </summary>
                  <div className="tile-form-expand">
                    <form action={createLessonAction.bind(null, course.id, modulesWithLessons[0]?.id || '')}>
                      <input type="hidden" name="lessonType" value="READING" />
                      
                      {modulesWithLessons.length > 0 && (
                        <div className="premium-input-wrap" style={{ marginBottom: '0.75rem' }}>
                          <label>Target Module *</label>
                          <select name="moduleId" required defaultValue={modulesWithLessons[0]?.id || ''}>
                            {modulesWithLessons.map((m, idx) => (
                              <option key={m.id} value={m.id}>
                                Module {idx + 1}: {m.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="premium-input-wrap">
                        <label>Lesson Title</label>
                        <input name="title" required placeholder="e.g., Introduction to the policy" />
                      </div>
                      <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                        <label>Content Body</label>
                        <textarea name="contentBody" rows={6} required placeholder="Start typing the lesson content..."></textarea>
                      </div>
                      <button type="submit" className="premium-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>Add Text Lesson</button>
                    </form>
                  </div>
                </details>

                <details className="premium-tile-card ppt-tile">
                  <summary>
                    <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg></div>
                    <div className="tile-text">
                      <strong>Slide Deck (PPTX / PDF)</strong>
                      <p>Upload a presentation file (.pptx, .pdf) or Embed from SharePoint.</p>
                    </div>
                  </summary>
                  <div className="tile-form-expand">
                    <PPTUploadClient 
                      courseId={course.id} 
                      moduleId={modulesWithLessons[0]?.id || ''} 
                      modules={modulesWithLessons.map(m => ({ id: m.id, title: m.title }))} 
                    />

                    <hr style={{ margin: '1.5rem 0', border: 'none', borderTop: '1px solid #e2e8f0' }} />
                    <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem', fontWeight: 600 }}>OR: Embed via URL</p>

                     <form action={createLessonAction.bind(null, course.id, modulesWithLessons[0]?.id || '')}>
                      <input type="hidden" name="lessonType" value="SLIDE_DECK" />
                      
                      {modulesWithLessons.length > 0 && (
                        <div className="premium-input-wrap" style={{ marginBottom: '0.75rem' }}>
                          <label>Target Module *</label>
                          <select name="moduleId" required defaultValue={modulesWithLessons[0]?.id || ''}>
                            {modulesWithLessons.map((m, idx) => (
                              <option key={m.id} value={m.id}>
                                Module {idx + 1}: {m.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="premium-input-wrap">
                        <label>Lesson Title</label>
                        <input name="title" required placeholder="e.g., Q1 All Hands Presentation" />
                      </div>
                      <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                        <label>Embed URL</label>
                        <input name="slideDeckUrl" required placeholder="https://..." />
                      </div>
                      <button type="submit" className="premium-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>Add Embed URL</button>
                    </form>
                  </div>
                </details>

                <details className="premium-tile-card video-tile">
                  <summary>
                    <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg></div>
                    <div className="tile-text">
                      <strong>Video Lesson</strong>
                      <p>Embed a video from Microsoft Stream.</p>
                    </div>
                  </summary>
                  <div className="tile-form-expand">
                     <form action={createLessonAction.bind(null, course.id, modulesWithLessons[0]?.id || '')}>
                      <input type="hidden" name="lessonType" value="VIDEO" />
                      
                      {modulesWithLessons.length > 0 && (
                        <div className="premium-input-wrap" style={{ marginBottom: '0.75rem' }}>
                          <label>Target Module *</label>
                          <select name="moduleId" required defaultValue={modulesWithLessons[0]?.id || ''}>
                            {modulesWithLessons.map((m, idx) => (
                              <option key={m.id} value={m.id}>
                                Module {idx + 1}: {m.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="premium-input-wrap">
                        <label>Lesson Title</label>
                        <input name="title" required placeholder="e.g., Walkthrough Tutorial" />
                      </div>
                      <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                        <label>Stream URL</label>
                        <input name="streamEmbedUrl" required placeholder="https://..." />
                      </div>
                      <button type="submit" className="premium-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>Add Video</button>
                    </form>
                  </div>
                </details>

                <details className="premium-tile-card doc-tile">
                  <summary>
                    <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg></div>
                    <div className="tile-text">
                      <strong>Word / PDF</strong>
                      <p>Link a reference document for trainees.</p>
                    </div>
                  </summary>
                  <div className="tile-form-expand">
                     <form action={createLessonAction.bind(null, course.id, modulesWithLessons[0]?.id || '')}>
                      <input type="hidden" name="lessonType" value="DOCUMENT" />
                      
                      {modulesWithLessons.length > 0 && (
                        <div className="premium-input-wrap" style={{ marginBottom: '0.75rem' }}>
                          <label>Target Module *</label>
                          <select name="moduleId" required defaultValue={modulesWithLessons[0]?.id || ''}>
                            {modulesWithLessons.map((m, idx) => (
                              <option key={m.id} value={m.id}>
                                Module {idx + 1}: {m.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="premium-input-wrap">
                        <label>Lesson Title</label>
                        <input name="title" required placeholder="e.g., Downloadable SOP PDF" />
                      </div>
                      <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                        <label>Document URL</label>
                        <input name="resourceUrl" required placeholder="https://..." />
                      </div>
                      <button type="submit" className="premium-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>Add Document</button>
                    </form>
                  </div>
                </details>
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  )
}
