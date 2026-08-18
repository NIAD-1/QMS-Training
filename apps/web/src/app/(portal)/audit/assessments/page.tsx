import { requireRole } from '@/modules/auth/authorization'
import { prisma } from '@/lib/prisma'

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

      {attemptsRaw.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Records</p>
          <h3>No assessments taken</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
            Evidence records will appear here as users complete module quizzes.
          </p>
        </section>
      ) : (
        <section className="admin-list">
          {attemptsRaw.map((attempt: any) => (
            <article key={attempt.id} className="admin-list-item" style={{ display: 'grid', gap: '0.6rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <strong>{attempt.user?.name || 'Unknown User'}</strong> <span className="stage-meta">({attempt.user?.email || 'N/A'})</span>
                  <p className="stage-meta" style={{ marginTop: '0.2rem' }}>
                    {attempt.course?.title || 'Unknown Course'} · {attempt.assessment?.title || 'Unknown Quiz'}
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
          ))}
        </section>
      )}
    </div>
  )
}
