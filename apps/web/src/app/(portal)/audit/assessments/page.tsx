import { requireRole } from '@/modules/auth/authorization'
import { prisma } from '@/lib/prisma'
import { formatDirectorateName } from '@/lib/constants/directorates'

export default async function AssessmentEvidencePage() {
  await requireRole(['ADMIN', 'AUDITOR'])

  const attemptsRaw = await prisma.assessmentAttempt.findMany({
    orderBy: { submittedAt: 'desc' },
    take: 100,
    include: {
      user: true,
      assessment: true,
      course: true,
    },
  })

  const totalAttempts = attemptsRaw.length
  const passedCount = attemptsRaw.filter((a) => a.passed).length
  const preTestCount = attemptsRaw.filter((a) => a.assessment?.stage === 'PRE_TEST').length
  const postTestCount = attemptsRaw.filter((a) => a.assessment?.stage === 'POST_TEST').length

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Audit & Compliance</p>
          <h2>Assessment Evidence Records</h2>
        </div>
        <p className="header-copy">
          Unalterable records of all Pre-Test diagnostic exams, Module quizzes, and Final Post-Tests with scores, timestamps, and pass/fail statuses for regulatory compliance.
        </p>
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem' }}>
          <a href="/audit" className="button-secondary" style={{ padding: '0.4rem 1rem' }}>
            ← Back to Audit Trail
          </a>
          <a href="/reporting" className="button-secondary" style={{ padding: '0.4rem 1rem' }}>
            View Reporting Dashboard →
          </a>
        </div>
      </header>

      {totalAttempts > 0 && (
        <section className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '1.5rem' }}>
          <article className="stat-card">
            <span className="stat-label">Total Attempts</span>
            <strong className="stat-value">{totalAttempts}</strong>
            <p className="stat-detail">Submitted across all courses</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Pre-Tests</span>
            <strong className="stat-value">{preTestCount}</strong>
            <p className="stat-detail">Diagnostic assessments</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Post-Tests</span>
            <strong className="stat-value">{postTestCount}</strong>
            <p className="stat-detail">Final certification exams</p>
          </article>
          <article className="stat-card">
            <span className="stat-label">Pass Rate</span>
            <strong className="stat-value">{totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0}%</strong>
            <p className="stat-detail">{passedCount} passed</p>
          </article>
        </section>
      )}

      {attemptsRaw.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Records</p>
          <h3>No assessments taken yet</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
            Evidence records will appear here as learners take Pre-Tests, Module Quizzes, and Post-Tests.
          </p>
        </section>
      ) : (
        <section className="admin-list">
          {attemptsRaw.map((attempt: any) => {
            const stage = attempt.assessment?.stage
            const stageLabel = stage === 'PRE_TEST' ? 'PRE-TEST' : stage === 'POST_TEST' ? 'POST-TEST' : 'MODULE QUIZ'
            const stageBg = stage === 'PRE_TEST' ? '#e0e7ff' : stage === 'POST_TEST' ? '#dcfce7' : '#fef3c7'
            const stageColor = stage === 'PRE_TEST' ? '#3730a3' : stage === 'POST_TEST' ? '#166534' : '#92400e'

            return (
              <article key={attempt.id} className="admin-list-item" style={{ display: 'grid', gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                      <span style={{ background: stageBg, color: stageColor, padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                        {stageLabel}
                      </span>
                      <strong>{attempt.user?.name || 'Unknown User'}</strong>
                      <span className="stage-meta">({attempt.user?.email || 'N/A'})</span>
                      <span style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #e2e8f0', padding: '0.12rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600 }}>
                        🏛️ {formatDirectorateName(attempt.user?.department)}
                      </span>
                    </div>
                    <p className="stage-meta" style={{ marginTop: '0.2rem' }}>
                      {attempt.course?.title || 'Unknown Course'} · {attempt.assessment?.title || 'Assessment'}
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
