import Link from 'next/link'

import { ProgressMeter } from '@/components/progress-meter'
import { requireUser } from '@/modules/auth/authorization'
import { getMandatoryTrainingForUser } from '@/modules/courses/repository'

export default async function MandatoryTrainingPage() {
  const user = await requireUser()
  const training = await getMandatoryTrainingForUser(user.id)

  const mandatory = training.filter((t) => t.mandatory)
  const optional = training.filter((t) => !t.mandatory)

  return (
    <div className="subpage-shell">
      <header className="subpage-header">
        <Link href="/dashboard" className="subpage-back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Home
        </Link>
        <div>
          <p className="eyebrow">My Training</p>
          <h2>Mandatory Training</h2>
        </div>
        <p className="header-copy">
          All training courses assigned to you. Complete mandatory courses before their expiration date.
        </p>
      </header>

      {training.length === 0 ? (
        <section className="feature-panel empty-state-panel">
          <p className="panel-label empty-state-label">No Assignments</p>
          <h3>No training assigned</h3>
          <p className="panel-copy empty-state-copy">
            You have no active training assignments at this time. When courses are assigned to you, they will appear here.
          </p>
        </section>
      ) : (
        <>
          {mandatory.length > 0 && (
            <section className="training-section">
              <h3 className="training-section-head">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" /></svg>
                Mandatory — {mandatory.length} course{mandatory.length !== 1 ? 's' : ''}
              </h3>
              <div className="training-list">
                {mandatory.map((item) => (
                  <Link key={item.id} href={`/courses/${encodeURIComponent(item.code)}`} className="training-card">
                    <div className="training-card-topline">
                      <span className="course-code">{item.code}</span>
                      <span className="status-pill" data-tone={item.statusTone}>{item.statusLabel}</span>
                      {item.mandatory && <span className="mandatory-badge">Mandatory</span>}
                    </div>

                    <h4>{item.title}</h4>

                    <div className="training-card-meta">
                      <span>{item.assignedLabel}</span>
                      <span className={item.isExpired ? 'training-expired' : item.daysRemaining !== null && item.daysRemaining <= 7 ? 'training-urgent' : ''}>
                        {item.dueLabel}
                      </span>
                      {item.daysRemaining !== null && !item.isExpired && item.status !== 'COMPLETED' && (
                        <span className={item.daysRemaining <= 3 ? 'training-expired' : item.daysRemaining <= 7 ? 'training-urgent' : 'training-safe'}>
                          {item.daysRemaining} day{item.daysRemaining !== 1 ? 's' : ''} remaining
                        </span>
                      )}
                      {item.isExpired && item.status !== 'COMPLETED' && (
                        <span className="training-expired">⚠ Expired</span>
                      )}
                      {item.completedLabel && (
                        <span className="training-completed">✓ {item.completedLabel}</span>
                      )}
                    </div>

                    <div className="training-card-progress">
                      <div className="progress-copy-row">
                        <span>{item.progressLabel}</span>
                        <span>{item.durationLabel}</span>
                      </div>
                      <ProgressMeter value={item.progressPercent} label={`${item.title} progress`} />
                    </div>

                    <footer className="course-card-footer">
                      <span>{item.moduleCount} module{item.moduleCount !== 1 ? 's' : ''}</span>
                      <span>{item.lessonCount} lesson{item.lessonCount !== 1 ? 's' : ''}</span>
                      {item.category && <span>{item.category}</span>}
                    </footer>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {optional.length > 0 && (
            <section className="training-section">
              <h3 className="training-section-head">
                Optional — {optional.length} course{optional.length !== 1 ? 's' : ''}
              </h3>
              <div className="training-list">
                {optional.map((item) => (
                  <Link key={item.id} href={`/courses/${encodeURIComponent(item.code)}`} className="training-card">
                    <div className="training-card-topline">
                      <span className="course-code">{item.code}</span>
                      <span className="status-pill" data-tone={item.statusTone}>{item.statusLabel}</span>
                    </div>
                    <h4>{item.title}</h4>
                    <div className="training-card-meta">
                      <span>{item.assignedLabel}</span>
                      <span>{item.dueLabel}</span>
                    </div>
                    <div className="training-card-progress">
                      <div className="progress-copy-row">
                        <span>{item.progressLabel}</span>
                        <span>{item.durationLabel}</span>
                      </div>
                      <ProgressMeter value={item.progressPercent} label={`${item.title} progress`} />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
