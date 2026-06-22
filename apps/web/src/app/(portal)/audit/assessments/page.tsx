import { requireRole } from '@/modules/auth/authorization'
import { adminDb } from '@/lib/firebase-admin'

type AssessmentAttemptEvidence = {
  id: string
  assessmentId: string
  courseId: string
  userId: string
  attemptNumber: number
  score: number
  passed: boolean
  submittedAt: string
}

export default async function AssessmentEvidencePage() {
  await requireRole(['ADMIN', 'AUDITOR'])

  // Fetch recent attempts
  const attemptsSnapshot = await adminDb
    .collection('assessment_attempts')
    .get()

  const attempts = attemptsSnapshot.docs
    .map(doc => ({ id: doc.id, ...doc.data() }) as AssessmentAttemptEvidence)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .slice(0, 100)

  // Fetch user data to map userId to name/email
  const usersSnapshot = await adminDb.collection('users').get()
  const userMap = new Map()
  usersSnapshot.forEach(doc => {
    userMap.set(doc.id, doc.data())
  })

  // Fetch course and assessment details
  const assessmentsSnapshot = await adminDb.collection('assessments').get()
  const assessmentMap = new Map()
  assessmentsSnapshot.forEach(doc => {
    assessmentMap.set(doc.id, doc.data())
  })

  const coursesSnapshot = await adminDb.collection('courses').get()
  const courseMap = new Map()
  coursesSnapshot.forEach(doc => {
    courseMap.set(doc.id, doc.data())
  })

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Audit</p>
          <h2>Assessment Evidence Records</h2>
        </div>
        <p className="header-copy">
          Unalterable records of all quiz attempts, scores, and completion statuses for regulatory compliance.
        </p>
      </header>

      {attempts.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Records</p>
          <h3>No assessments taken</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
            Evidence records will appear here as users complete module quizzes.
          </p>
        </section>
      ) : (
        <section className="admin-list">
          {attempts.map((attempt) => {
            const user = userMap.get(attempt.userId)
            const assessment = assessmentMap.get(attempt.assessmentId)
            const course = courseMap.get(attempt.courseId)

            return (
              <article key={attempt.id} className="admin-list-item" style={{ display: 'grid', gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{user?.name || 'Unknown User'}</strong> <span className="stage-meta">({user?.email || 'N/A'})</span>
                    <p className="stage-meta" style={{ marginTop: '0.2rem' }}>
                      {course?.title || 'Unknown Course'} · {assessment?.title || 'Unknown Quiz'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ textAlign: 'right' }}>
                      <p className="stage-meta" style={{ marginBottom: '0.2rem' }}>Attempt #{attempt.attemptNumber}</p>
                      <span className="stage-meta">
                        {new Date(attempt.submittedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-end', minWidth: '4.5rem' }}>
                      <strong style={{ fontSize: '1.2rem', color: attempt.passed ? 'var(--brand-green-700)' : 'var(--tone-warning)' }}>
                        {attempt.score}%
                      </strong>
                      <span className="status-pill" data-tone={attempt.passed ? 'success' : 'warning'}>
                        {attempt.passed ? 'PASSED' : 'FAILED'}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
