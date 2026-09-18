import Link from 'next/link'

import { ProgressMeter } from '@/components/progress-meter'
import { requireUser } from '@/modules/auth/authorization'
import { getLearningRecord } from '@/modules/courses/repository'

export default async function LearningRecordPage() {
  const user = await requireUser()
  const records = await getLearningRecord(user.id)

  const inProgress = records.filter((r) => r.status === 'IN_PROGRESS' || r.status === 'ASSIGNED')
  const completed = records.filter((r) => r.status === 'COMPLETED')
  const overdue = records.filter((r) => r.status === 'OVERDUE')

  const totalLessons = records.reduce((s, r) => s + r.totalLessons, 0)
  const totalCompleted = records.reduce((s, r) => s + r.completedLessons, 0)
  const overallPercent = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1.25rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <header style={{ marginBottom: '2rem' }}>
        <Link 
          href="/dashboard" 
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#0f5132', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', marginBottom: '1rem' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Back to Executive Dashboard
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <span style={{ backgroundColor: '#eaf5ee', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            NAFDAC Staff Transcript
          </span>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Compliance &amp; Milestone Records
          </span>
        </div>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem', letterSpacing: '-0.02em' }}>
          My Learning Record
        </h1>
        <p style={{ margin: 0, fontSize: '0.95rem', color: '#64748b', maxWidth: '44rem', lineHeight: 1.5 }}>
          Your verified compliance position, active lessons underway, and certified training completions across all assigned NAFDAC QMS curricula.
        </p>
      </header>

      {/* ── Executive Metric Strip ────────────────────────────── */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Overall Progress</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f5132', margin: '0.25rem 0' }}>{overallPercent}%</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Across assigned courses</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Lessons Done</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0284c7', margin: '0.25rem 0' }}>{totalCompleted} <span style={{ fontSize: '1rem', fontWeight: 500, color: '#94a3b8' }}>/ {totalLessons}</span></div>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Modules &amp; readings</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Completed</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f5132', margin: '0.25rem 0' }}>{completed.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#0f5132', fontWeight: 600 }}>Courses certified</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>In Progress</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>{inProgress.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Active courses</div>
        </div>

        {overdue.length > 0 && (
          <div style={{ backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '1.25rem' }}>
            <div style={{ fontSize: '0.78rem', color: '#e11d48', fontWeight: 700, textTransform: 'uppercase' }}>Overdue</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#be123c', margin: '0.25rem 0' }}>{overdue.length}</div>
            <div style={{ fontSize: '0.8rem', color: '#e11d48', fontWeight: 600 }}>Urgent completion needed</div>
          </div>
        )}
      </section>

      {records.length === 0 ? (
        <section style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: '#f8fafc', borderRadius: '14px', border: '1px dashed #cbd5e1' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>No Records Found</p>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.5rem 0' }}>No training records yet</h3>
          <p style={{ color: '#64748b', maxWidth: '32rem', margin: '0 auto', fontSize: '0.92rem' }}>
            Once you start any assigned training, your lesson milestones, quiz scores, and certifications will be tracked here.
          </p>
        </section>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {records.map((record) => (
            <Link 
              key={record.courseId} 
              href={`/courses/${encodeURIComponent(record.code)}`} 
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '1.5rem',
                textDecoration: 'none',
                color: 'inherit',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f5132', backgroundColor: '#eaf5ee', padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                    {record.code}
                  </span>
                  <span className="status-pill" data-tone={record.statusTone}>
                    {record.statusLabel}
                  </span>
                  {record.category && (
                    <span style={{ fontSize: '0.75rem', color: '#64748b', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                      {record.category}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Last active: {record.lastActivityLabel}
                </span>
              </div>

              <div>
                <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  {record.title}
                </h3>

                {/* Current position */}
                {record.currentModuleTitle && record.status !== 'COMPLETED' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#475569', marginTop: '0.3rem' }}>
                    <span style={{ fontWeight: 700, color: '#0f5132' }}>Current lesson:</span>
                    <strong>{record.currentModuleTitle}</strong>
                    {record.currentLessonTitle && (
                      <span style={{ color: '#64748b' }}>→ {record.currentLessonTitle}</span>
                    )}
                  </div>
                )}

                {record.status === 'COMPLETED' && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#065f46', backgroundColor: '#ecfdf5', padding: '0.25rem 0.65rem', borderRadius: '6px', fontWeight: 700, marginTop: '0.3rem' }}>
                    <span>✓ Fully Completed &amp; Passed</span>
                  </div>
                )}
              </div>

              {/* Progress bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
                  <span>{record.completedLessons} of {record.totalLessons} lessons ({record.progressPercent}%)</span>
                  <span>{record.durationLabel}</span>
                </div>
                <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${record.progressPercent}%`, height: '100%', backgroundColor: '#0f5132', borderRadius: '999px' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: '0.85rem' }}>
                <span className={record.isExpired ? 'training-expired' : record.daysRemaining !== null && record.daysRemaining <= 7 ? 'training-urgent' : ''}>
                  {record.daysRemaining !== null && record.status !== 'COMPLETED'
                    ? `${record.dueLabel} · ${record.daysRemaining >= 0 ? `${record.daysRemaining} day${record.daysRemaining !== 1 ? 's' : ''} left` : 'expired'}`
                    : record.dueLabel}
                </span>
                <span style={{ color: '#0f5132', fontWeight: 700 }}>
                  {record.status === 'COMPLETED' ? 'Review Course Curriculum →' : 'Continue Course →'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
