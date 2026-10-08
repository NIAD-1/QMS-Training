import { notFound } from 'next/navigation'
import Link from 'next/link'

import { requireRole } from '@/modules/auth/authorization'
import {
  getCourseByCode,
  getModulesForCourse,
  getLessonsForModule,
  getAssessmentsForCourse,
  getAssignedUsersForCourse,
} from '@/modules/courses/repository'
import {
  updateCourseAction,
  updateCourseSettingsAction,
} from '@/modules/admin/actions'
import { getAllUsers } from '@/modules/users/repository'
import { QuizBuilderClient } from './quiz-builder-client'
import { AddContentClient } from './add-content-client'
import { CurriculumSidebarClient } from './curriculum-sidebar-client'
import { CurriculumOverviewClient } from './curriculum-overview-client'
import { AssignedLearnersClient } from './assigned-learners-client'
import { CourseAssignmentHubClient } from './course-assignment-hub-client'
import { LiveCourseStudioHubClient } from './live-course-studio-hub-client'
import { CourseAdminActions } from '../course-admin-actions'
import {
  getTrainingSessionsForCourse,
  getSessionAccessRequestsForCourse,
} from '@/modules/live-training/repository'
import { LiveClassesClient } from './live-classes-client'

type Props = {
  params: Promise<{ courseCode: string }>
}

export default async function AdminCourseStudioPage({ params }: Props) {
  const { courseCode } = await params
  console.log(`[AdminCourseStudio] Request received for course: ${courseCode}`)

  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  let decodedCode = courseCode || ''
  try {
    decodedCode = decodeURIComponent(courseCode || '')
  } catch {
    decodedCode = courseCode || ''
  }

  let course = await getCourseByCode(decodedCode)
  if (!course && decodedCode !== courseCode) {
    course = await getCourseByCode(courseCode)
  }
  if (!course) {
    console.warn(`[AdminCourseStudio] Course not found for code: "${courseCode}" (decoded: "${decodedCode}")`)
    notFound()
  }
  console.log(`[AdminCourseStudio] Successfully resolved course ${course.code} (ID: ${course.id})`)

  // Safely fetch all dependencies with error boundaries per promise
  const [allUsers, assignedLearners, modules, assessments, liveSessions, accessRequests] = await Promise.all([
    getAllUsers().catch((err) => {
      console.error(`[AdminCourseStudio] getAllUsers error:`, err)
      return []
    }),
    getAssignedUsersForCourse(course.id).catch((err) => {
      console.error(`[AdminCourseStudio] getAssignedUsersForCourse error:`, err)
      return []
    }),
    getModulesForCourse(course.id).catch((err) => {
      console.error(`[AdminCourseStudio] getModulesForCourse error:`, err)
      return []
    }),
    getAssessmentsForCourse(course.id).catch((err) => {
      console.error(`[AdminCourseStudio] getAssessmentsForCourse error:`, err)
      return []
    }),
    getTrainingSessionsForCourse(course.id).catch((err) => {
      console.error(`[AdminCourseStudio] getTrainingSessionsForCourse error:`, err)
      return []
    }),
    getSessionAccessRequestsForCourse(course.id).catch((err) => {
      console.error(`[AdminCourseStudio] getSessionAccessRequestsForCourse error:`, err)
      return []
    }),
  ])

  const canEdit = user.role === 'ADMIN' || course.createdById === user.id

  const modulesWithLessons = await Promise.all(
    (modules || []).map(async (mod) => {
      try {
        const lessons = await getLessonsForModule(mod.id)
        return { ...mod, lessons: Array.isArray(lessons) ? lessons : [] }
      } catch (err) {
        console.error(`[AdminCourseStudio] getLessonsForModule error for ${mod.id}:`, err)
        return { ...mod, lessons: [] }
      }
    })
  )

  // Fetch assessments for pre/post-test display
  const preTest = (assessments || []).find((a) => a.stage === 'PRE_TEST')
  const postTest = (assessments || []).find((a) => a.stage === 'POST_TEST')

  const isPublished = course.status === 'PUBLISHED'
  const isMandatory = ((course as Record<string, unknown>).isMandatory as boolean) ?? false
  const visibility = ((course as Record<string, unknown>).visibility as string) ?? 'PRIVATE'
  const defaultDeadlineDays = ((course as Record<string, unknown>).defaultDeadlineDays as number | null) ?? null
  const certificateExpiryDays = ((course as Record<string, unknown>).certificateExpiryDays as number | null) ?? null

  const isLiveCourse = Boolean(
    (liveSessions && liveSessions.length > 0) ||
      course.category?.toLowerCase()?.includes('live') ||
      course.category?.toLowerCase()?.includes('webinar') ||
      course.category?.toLowerCase()?.includes('masterclass') ||
      course.title?.toLowerCase()?.includes('interactive') ||
      course.title?.toLowerCase()?.includes('live') ||
      course.title?.toLowerCase()?.includes('webinar') ||
      course.title?.toLowerCase()?.includes('masterclass')
  )

  // ── REUSABLE WORKSPACE SECTIONS ──

  const CourseInfoSection = (
    <div className="premium-editor-section" id="course-settings-section">
      <div className="section-header-block">
        <h2>Course Information</h2>
        <p>Update metadata, categories, and syllabus overviews shown to trainees.</p>
      </div>

      <form action={updateCourseAction} className="premium-glass-form">
        <input type="hidden" name="courseId" value={course.id} />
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
          <button type="submit" className="premium-btn-primary" disabled={!canEdit}>
            Save Metadata
          </button>
        </div>
      </form>
    </div>
  )

  const TrainingSettingsSection = (
    <div className="premium-editor-section">
      <div className="section-header-block">
        <h2>Training Settings &amp; Access Policies</h2>
        <p>Configure mandatory status, visibility, learning objectives, and completion deadlines.</p>
      </div>

      <form action={updateCourseSettingsAction} className="premium-glass-form">
        <input type="hidden" name="courseId" value={course.id} />
        <div className="settings-toggle-row">
          <label className="toggle-label" htmlFor="isMandatory">
            <div className="toggle-info">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <div>
                <strong>Mandatory Training</strong>
                <p>Staff must complete this course within the deadline period</p>
              </div>
            </div>
            <input
              type="checkbox"
              id="isMandatory"
              name="isMandatory"
              defaultChecked={isMandatory}
              className="toggle-checkbox"
            />
            <span className="toggle-switch"></span>
          </label>
        </div>

        <div className="settings-toggle-row" style={{ marginTop: '1rem' }}>
          <div className="toggle-info" style={{ marginBottom: '0.75rem' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <div>
              <strong>Course Visibility</strong>
              <p>Control who can see this course in the catalogue</p>
            </div>
          </div>
          <div className="visibility-radio-group">
            <label className={`visibility-option ${visibility === 'PUBLIC' ? 'active' : ''}`}>
              <input type="radio" name="visibility" value="PUBLIC" defaultChecked={visibility === 'PUBLIC'} />
              <div className="visibility-card">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
                <strong>Public</strong>
                <p>All staff can see and self-enroll</p>
              </div>
            </label>
            <label className={`visibility-option ${visibility === 'PRIVATE' ? 'active' : ''}`}>
              <input type="radio" name="visibility" value="PRIVATE" defaultChecked={visibility === 'PRIVATE'} />
              <div className="visibility-card">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <strong>Private (Assigned Only)</strong>
                <p>Restricted strictly to assigned officers</p>
              </div>
            </label>
          </div>
        </div>

        <div className="premium-input-wrap" style={{ marginTop: '1.5rem' }}>
          <label>Course Learning Objectives</label>
          <textarea
            name="objectives"
            rows={4}
            defaultValue={Array.isArray(course.objectives) ? course.objectives.join('\n') : ''}
            placeholder="Enter each objective on a new line, e.g.:&#10;Understand NAFDAC QMS compliance protocols&#10;Master internal audit procedures&#10;Pass the final post-test assessment to earn certification"
          />
          <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
            Enter one objective per line. These will be highlighted on the Course Preview page.
          </small>
        </div>

        <div className="form-grid-2" style={{ marginTop: '1.5rem' }}>
          <div className="premium-input-wrap">
            <label>Default Deadline (days from assignment)</label>
            <input
              name="defaultDeadlineDays"
              type="number"
              min="1"
              defaultValue={defaultDeadlineDays ?? ''}
              placeholder="e.g. 30"
            />
            <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
              Auto-sets due date when course is assigned
            </small>
          </div>
          <div className="premium-input-wrap">
            <label>Certificate Validity (days)</label>
            <input
              name="certificateExpiryDays"
              type="number"
              min="1"
              defaultValue={certificateExpiryDays ?? ''}
              placeholder="e.g. 365"
            />
            <small style={{ color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
              Leave blank for non-expiring certificates
            </small>
          </div>
        </div>

        <div className="form-submit-row">
          <button type="submit" className="premium-btn-primary" disabled={!canEdit}>
            Save Settings
          </button>
        </div>
      </form>
    </div>
  )

  const AssessmentsSection = (
    <div className="premium-editor-section" id="assessments-section">
      <div className="section-header-block">
        <h2>{isLiveCourse ? 'Optional Certification Assessments' : 'Training Pipeline'}</h2>
        <p>
          {isLiveCourse
            ? 'Configure optional diagnostic pre-tests or certification post-tests to evaluate comprehension after the live masterclass.'
            : 'Configure the Pre-Test → Training → Post-Test flow. Learners must complete the pre-test before accessing training content, and pass the post-test to earn a certificate.'}
        </p>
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
            <div className="pipeline-number">4</div>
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
          existingQuestions={preTest?.questions?.map((q) => ({
            questionText: q?.questionText || '',
            options: Array.isArray(q?.answerOptions) ? (q.answerOptions as string[]) : [],
            correctAnswer: q?.correctAnswer || '',
          }))}
          existingQuestionCount={preTest?.questions?.length}
        />

        {modulesWithLessons.length > 0 ? (
          modulesWithLessons.map((mod, modIdx) => {
            const modQuiz = (assessments || []).find((a) => a.stage === 'MODULE_QUIZ' && a.moduleId === mod.id)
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
                existingQuestions={modQuiz?.questions?.map((q) => ({
                  questionText: q?.questionText || '',
                  options: Array.isArray(q?.answerOptions) ? (q.answerOptions as string[]) : [],
                  correctAnswer: q?.correctAnswer || '',
                }))}
                existingQuestionCount={modQuiz?.questions?.length}
              />
            )
          })
        ) : (
          <QuizBuilderClient
            courseId={course.id}
            stage="MODULE_QUIZ"
            existingTitle={(assessments || []).find((a) => a.stage === 'MODULE_QUIZ')?.title}
            existingQuestionCount={(assessments || []).find((a) => a.stage === 'MODULE_QUIZ')?.questions?.length}
          />
        )}

        <QuizBuilderClient
          courseId={course.id}
          stage="POST_TEST"
          existingTitle={postTest?.title}
          existingPassScore={postTest?.passScore}
          existingInstructions={postTest?.instructions}
          existingMaxAttempts={postTest?.maxAttempts}
          existingQuestions={postTest?.questions?.map((q) => ({
            questionText: q?.questionText || '',
            options: Array.isArray(q?.answerOptions) ? (q.answerOptions as string[]) : [],
            correctAnswer: q?.correctAnswer || '',
          }))}
          existingQuestionCount={postTest?.questions?.length}
        />
      </div>
    </div>
  )

  const CurriculumOverviewSection = (
    <CurriculumOverviewClient courseId={course.id} modules={modulesWithLessons} canEdit={canEdit} />
  )

  const AddContentSection = <AddContentClient courseId={course.id} modules={modulesWithLessons} />

  return (
    <div className="premium-studio-layout" style={{ backgroundColor: '#f8fafc' }}>
      {/* Top Navbar */}
      <header className="premium-studio-navbar">
        <div className="premium-nav-left">
          <Link href="/admin/courses" className="premium-back-link">
            <div className="icon-circle">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </div>
            <span>Studio</span>
          </Link>
          <div className="premium-nav-divider"></div>
          <div className="premium-title-block">
            <span className="premium-course-code">{course.code}</span>
            <h1 style={{ fontSize: '1.1rem' }}>{course.title}</h1>
            <span
              className={`premium-status-badge ${isPublished ? 'published' : 'draft'}`}
              style={{ marginLeft: '0.5rem', transform: 'scale(0.85)', transformOrigin: 'left center' }}
            >
              <span className={`dot ${isPublished ? 'pulse-dot' : ''}`}></span>
              {course.status}
            </span>
          </div>
        </div>
        <div className="premium-nav-right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <CourseAdminActions courseId={course.id} courseCode={course.code} status={course.status} />
          <Link href={`/courses/${course.code}?preview=true`} className="premium-action-btn" target="_blank">
            Preview Player &amp; Stage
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
          liveSessionsCount={(liveSessions || []).length}
        />

        {/* Main Content Area */}
        <main className="premium-editor-main">
          <div className="editor-content-wrapper">
            {!canEdit && (
              <div
                style={{
                  background: '#fefce8',
                  border: '1px solid #fef08a',
                  padding: '1rem 1.25rem',
                  borderRadius: '10px',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: '#854d0e',
                  fontSize: '0.9rem',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <span>
                  <strong>Read-Only Mode:</strong> This course was created by another author. As a Course Creator, you can
                  view the curriculum, but only the original author or a System Administrator can modify this course.
                </span>
              </div>
            )}

            {/* Live Operations Flight Deck when Live Course */}
            {isLiveCourse && (
              <LiveCourseStudioHubClient
                courseId={course.id}
                courseCode={course.code}
                courseTitle={course.title}
                courseCategory={course.category}
                sessions={liveSessions || []}
                canEdit={canEdit}
              />
            )}

            {isLiveCourse ? (
              /* Live Course Layout: 4-Stage Synchronous Architecture */
              <>
                {/* Stage 1: 5-Minute Timed Pre-Test */}
                <div className="premium-editor-section" id="stage-1-pretest-section" style={{ borderLeft: '4px solid #0f5132' }}>
                  <div className="section-header-block">
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#065f46', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginBottom: '0.4rem' }}>
                      Stage 1 Setup
                    </span>
                    <h2>Baseline Pre-Test (5-Minute Timed)</h2>
                    <p>
                      Configure the baseline diagnostic assessment required before trainees enter the live classroom. The player enforces a strict 5-minute countdown and automatically submits answers at 00:00.
                    </p>
                  </div>

                  <QuizBuilderClient
                    courseId={course.id}
                    stage="PRE_TEST"
                    existingTitle={preTest?.title || 'Pre-Test Diagnostic Assessment'}
                    existingPassScore={preTest?.passScore || 0}
                    existingInstructions={preTest?.instructions || 'Please complete this 5-minute baseline diagnostic evaluation before joining the live training.'}
                    existingMaxAttempts={preTest?.maxAttempts}
                    existingQuestions={preTest?.questions?.map((q) => ({
                      questionText: q?.questionText || '',
                      options: Array.isArray(q?.answerOptions) ? (q.answerOptions as string[]) : [],
                      correctAnswer: q?.correctAnswer || '',
                    }))}
                    existingQuestionCount={preTest?.questions?.length}
                  />
                </div>

                {/* Stage 2: Live Meeting & Virtual Classroom */}
                <div id="stage-2-live-classes-section">
                  <LiveClassesClient
                    courseId={course.id}
                    courseCode={course.code}
                    courseTitle={course.title}
                    canEdit={canEdit}
                    sessions={liveSessions || []}
                    accessRequests={accessRequests || []}
                    allStaff={allUsers || []}
                  />
                </div>

                {/* Stage 3: 5-Minute Timed Post-Test */}
                <div className="premium-editor-section" id="stage-3-posttest-section" style={{ borderLeft: '4px solid #0f5132' }}>
                  <div className="section-header-block">
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#065f46', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginBottom: '0.4rem' }}>
                      Stage 3 Setup
                    </span>
                    <h2>Final Post-Test (5-Minute Timed)</h2>
                    <p>
                      Configure the final evaluation trainees must complete immediately after the live meeting concludes to demonstrate mastery. The player enforces a 5-minute auto-submit countdown.
                    </p>
                  </div>

                  <QuizBuilderClient
                    courseId={course.id}
                    stage="POST_TEST"
                    existingTitle={postTest?.title || 'Final Mastery Post-Test'}
                    existingPassScore={postTest?.passScore || 70}
                    existingInstructions={postTest?.instructions || 'Complete this 5-minute post-test following the live training to demonstrate subject mastery.'}
                    existingMaxAttempts={postTest?.maxAttempts}
                    existingQuestions={postTest?.questions?.map((q) => ({
                      questionText: q?.questionText || '',
                      options: Array.isArray(q?.answerOptions) ? (q.answerOptions as string[]) : [],
                      correctAnswer: q?.correctAnswer || '',
                    }))}
                    existingQuestionCount={postTest?.questions?.length}
                  />
                </div>

                {/* Stage 4: Attendance PIN & Audience Certification */}
                <div id="stage-4-attendance-section" className="premium-editor-section" style={{ borderLeft: '4px solid #0f5132' }}>
                  <div className="section-header-block">
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#065f46', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginBottom: '0.4rem' }}>
                      Stage 4 Setup
                    </span>
                    <h2>Attendance Verification PIN &amp; Trainee Roster</h2>
                    <p>
                      Announce the official 6-digit attendance code during the session. Trainees can only submit this code after completing the 5-minute Post-Test.
                    </p>
                  </div>

                  <div id="course-assignment-section">
                    <CourseAssignmentHubClient
                      courseId={course.id}
                      courseCode={course.code}
                      courseTitle={course.title}
                      allStaff={allUsers || []}
                      defaultDeadlineDays={defaultDeadlineDays}
                      isMandatoryInitial={isMandatory}
                      canEdit={canEdit}
                    />

                    <AssignedLearnersClient
                      courseId={course.id}
                      courseCode={course.code}
                      courseTitle={course.title}
                      learners={assignedLearners || []}
                      canEdit={canEdit}
                    />
                  </div>
                </div>

                {/* Course Metadata & Operational Policies */}
                {CourseInfoSection}
                {TrainingSettingsSection}

                {/* Optional Supplementary Handouts (If modules exist) */}
                {modulesWithLessons.length > 0 && (
                  <div id="supplementary-handouts-section" className="premium-editor-section">
                    <div className="section-header-block">
                      <h2>Supplementary Reading Handouts</h2>
                      <p>Reference syllabus reading notes and documents attached to this live training.</p>
                    </div>
                    {CurriculumOverviewSection}
                  </div>
                )}
              </>
            ) : (
              /* Standard Asynchronous Course Layout */
              <>
                {CourseInfoSection}
                {TrainingSettingsSection}

                <div id="course-assignment-section">
                  <CourseAssignmentHubClient
                    courseId={course.id}
                    courseCode={course.code}
                    courseTitle={course.title}
                    allStaff={allUsers || []}
                    defaultDeadlineDays={defaultDeadlineDays}
                    isMandatoryInitial={isMandatory}
                    canEdit={canEdit}
                  />

                  <AssignedLearnersClient
                    courseId={course.id}
                    courseCode={course.code}
                    courseTitle={course.title}
                    learners={assignedLearners || []}
                    canEdit={canEdit}
                  />
                </div>

                {AssessmentsSection}

                <LiveClassesClient
                  courseId={course.id}
                  courseCode={course.code}
                  courseTitle={course.title}
                  canEdit={canEdit}
                  sessions={liveSessions || []}
                  accessRequests={accessRequests || []}
                  allStaff={allUsers || []}
                />

                {CurriculumOverviewSection}
                {AddContentSection}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
