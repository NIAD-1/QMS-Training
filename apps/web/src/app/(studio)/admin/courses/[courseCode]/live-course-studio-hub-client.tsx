import Link from 'next/link'
import type { TrainingSession } from '@/modules/live-training/types'

type Props = {
  courseCode: string
  courseTitle: string
  sessions: TrainingSession[]
  currentTimeMs: number
  hasPreTest: boolean
  hasPostTest: boolean
  hasAudience: boolean
}

const workflow = [
  { id: 'stage-1-pretest-section', label: 'Baseline assessment', short: 'Pre-test' },
  { id: 'stage-2-live-classes-section', label: 'Live delivery', short: 'Session' },
  { id: 'stage-3-posttest-section', label: 'Final assessment', short: 'Post-test' },
  { id: 'stage-4-attendance-section', label: 'Attendance and audience', short: 'Evidence' },
]

function statusLabel(status: TrainingSession['status']) {
  if (status === 'LIVE') return 'Live now'
  if (status === 'COMPLETED') return 'Completed'
  if (status === 'CANCELLED') return 'Cancelled'
  return 'Scheduled'
}

export function LiveCourseStudioHubClient({ courseCode, courseTitle, sessions, currentTimeMs, hasPreTest, hasPostTest, hasAudience }: Props) {
  const orderedSessions = [...sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const operationalSessions = orderedSessions.filter((session) => session.status !== 'CANCELLED')
  const activeSession = operationalSessions.find((session) => session.status === 'LIVE')
  const nextSession = operationalSessions.find((session) => session.status === 'SCHEDULED' && new Date(session.startsAt).getTime() >= currentTimeMs)
  const session = activeSession || nextSession || operationalSessions.at(-1)
  const sessionCount = operationalSessions.length
  const readiness = [hasPreTest, sessionCount > 0, hasPostTest, hasAudience]
  const readyCount = readiness.filter(Boolean).length

  return (
    <section className="live-studio-overview" aria-labelledby="live-studio-title">
      <div className="live-studio-overview-head">
        <div>
          <p className="live-studio-kicker">Course operations / {courseCode}</p>
          <h2 id="live-studio-title">Live delivery plan</h2>
          <p className="live-studio-description">{courseTitle} · {sessionCount} {sessionCount === 1 ? 'session' : 'sessions'} · {readyCount} of 4 operational areas configured</p>
        </div>
        <div className="live-studio-head-actions">
          {activeSession ? (
            <Link className="live-studio-primary-action" href={`/dashboard/live/${activeSession.id}`}>Open live room</Link>
          ) : (
            <a className="live-studio-primary-action" href="#stage-2-live-classes-section">Manage sessions</a>
          )}
          <Link className="live-studio-secondary-action" href={`/courses/${encodeURIComponent(courseCode)}?preview=true`} target="_blank">Preview learner view</Link>
        </div>
      </div>

      {session ? (
        <div className="live-studio-current-session">
          <span className={`live-studio-status live-studio-status-${session.status.toLowerCase()}`}>
            {statusLabel(session.status)}
          </span>
          <div className="live-studio-session-copy">
            <strong>{session.title}</strong>
            <span>
              {new Date(session.startsAt).toLocaleString('en-GB', {
                weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
                hour: '2-digit', minute: '2-digit', timeZone: session.timezone || 'Africa/Lagos', timeZoneName: 'short',
              })}
              {' · '}{session.deliveryProvider === 'JITSI' ? 'Jitsi Meet' : session.deliveryProvider === 'TEAMS' ? 'Microsoft Teams' : 'Live stream'}
              {' · '}{session.visibility === 'PRIVATE' ? 'Invited audience' : 'Course audience'}
            </span>
          </div>
          {session.status === 'SCHEDULED' && <span className="live-studio-state-note">Room opens when organizer starts</span>}
          {session.status === 'LIVE' && <span className="live-studio-state-note">Started {session.startedAt ? new Date(session.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: session.timezone || 'Africa/Lagos' }) : 'just now'}</span>}
        </div>
      ) : (
        <div className="live-studio-empty-session">
          <strong>No session scheduled</strong>
          <span>Set the trainer, meeting platform, time, audience, and attendance evidence in Live delivery.</span>
          <a href="#stage-2-live-classes-section">Schedule a session</a>
        </div>
      )}

      <nav className="live-studio-workflow" aria-label="Live course setup">
        {workflow.map((item, index) => {
          const configured = readiness[index]
          return (
            <a key={item.id} href={`#${item.id}`} className={`live-studio-step${configured ? ' is-configured' : ''}`}>
              <span className="live-studio-step-number">{configured ? '✓' : `0${index + 1}`}</span>
              <span><strong>{item.short}</strong><small>{configured ? item.label : `Set up ${item.label.toLowerCase()}`}</small></span>
              {index < workflow.length - 1 && <span className="live-studio-step-divider" aria-hidden="true" />}
            </a>
          )
        })}
      </nav>
    </section>
  )
}
