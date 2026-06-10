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
    <div className="subpage-shell">
      <header className="subpage-header">
        <Link href="/dashboard" className="subpage-back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Home
        </Link>
        <div>
          <p className="eyebrow">Progress</p>
          <h2>Learning Record</h2>
        </div>
        <p className="header-copy">
          Your current position across all assigned training.
        </p>
      </header>

      {/* Overall summary */}
      <section className="record-summary">
        <div className="record-summary-stat">
          <strong>{overallPercent}%</strong>
          <span>Overall Progress</span>
        </div>
        <div className="record-summary-stat">
          <strong>{totalCompleted}/{totalLessons}</strong>
          <span>Lessons Completed</span>
        </div>
        <div className="record-summary-stat">
          <strong>{completed.length}</strong>
          <span>Courses Complete</span>
        </div>
        <div className="record-summary-stat">
          <strong>{inProgress.length}</strong>
          <span>In Progress</span>
        </div>
        {overdue.length > 0 && (
          <div className="record-summary-stat record-summary-warn">
            <strong>{overdue.length}</strong>
            <span>Overdue</span>
          </div>
        )}
      </section>

      {records.length === 0 ? (
        <section className="feature-panel empty-state-panel">
          <p className="panel-label empty-state-label">No Records</p>
          <h3>No training records yet</h3>
          <p className="panel-copy empty-state-copy">
            Once you start any assigned training, your progress will be tracked here.
          </p>
        </section>
      ) : (
        <div className="record-list">
          {records.map((record) => (
            <Link key={record.courseId} href={`/courses/${encodeURIComponent(record.code)}`} className="record-card">
              <div className="record-card-topline">
                <span className="course-code">{record.code}</span>
                <span className="status-pill" data-tone={record.statusTone}>{record.statusLabel}</span>
                {record.category && <span className="surface-chip">{record.category}</span>}
              </div>

              <h4>{record.title}</h4>

              {/* Current position */}
              {record.currentModuleTitle && record.status !== 'COMPLETED' && (
                <div className="record-position">
                  <span className="record-position-label">Currently on</span>
                  <strong>{record.currentModuleTitle}</strong>
                  {record.currentLessonTitle && (
                    <span className="record-position-lesson">→ {record.currentLessonTitle}</span>
                  )}
                </div>
              )}

              {record.status === 'COMPLETED' && (
                <div className="record-position record-position-done">
                  <span className="record-position-label">✓ All lessons completed</span>
                </div>
              )}

              <div className="record-card-progress">
                <div className="progress-copy-row">
                  <span>{record.completedLessons}/{record.totalLessons} lessons</span>
                  <span>{record.durationLabel}</span>
                </div>
                <ProgressMeter value={record.progressPercent} label={`${record.title} progress`} />
              </div>

              <div className="record-card-footer">
                <span>Last activity: {record.lastActivityLabel}</span>
                <span className={record.isExpired ? 'training-expired' : record.daysRemaining !== null && record.daysRemaining <= 7 ? 'training-urgent' : ''}>
                  {record.daysRemaining !== null && record.status !== 'COMPLETED'
                    ? `${record.dueLabel} · ${record.daysRemaining >= 0 ? `${record.daysRemaining} day${record.daysRemaining !== 1 ? 's' : ''} left` : 'expired'}`
                    : record.dueLabel}
                </span>
                <span>{record.progressPercent}% complete</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
