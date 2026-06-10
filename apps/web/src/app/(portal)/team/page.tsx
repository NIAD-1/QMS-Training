import { requireRole } from '@/modules/auth/authorization'
import { ProgressMeter } from '@/components/progress-meter'
import { getTeamMembers } from '@/modules/users/repository'
import { getAssignmentsForUser } from '@/modules/courses/repository'

export default async function TeamPage() {
  const user = await requireRole(['SUPERVISOR', 'ADMIN'])
  const teamMembers = await getTeamMembers(user.id)

  const memberStats = await Promise.all(
    teamMembers.map(async (member) => {
      const assignments = await getAssignmentsForUser(member.id)
      const total = assignments.length
      const completed = assignments.filter((a) => a.status === 'COMPLETED').length
      const overdue = assignments.filter((a) => a.status === 'OVERDUE').length
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0

      return { ...member, total, completed, overdue, rate }
    })
  )

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Team</p>
          <h2>Team Training Status</h2>
        </div>
        <p className="header-copy">
          Monitor training completion and compliance for your direct reports.
        </p>
      </header>

      {memberStats.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Team Members</p>
          <h3>No direct reports found</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
            Team members will appear here when they are assigned to you as their supervisor.
          </p>
        </section>
      ) : (
        <section className="admin-list">
          {memberStats.map((member) => (
            <article key={member.id} className="admin-list-item">
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{member.name}</strong>
                    <p className="stage-meta">{member.email} · {member.department}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                    <span className="stage-meta">{member.completed}/{member.total} courses</span>
                    {member.overdue > 0 && (
                      <span className="status-pill" data-tone="warning">{member.overdue} overdue</span>
                    )}
                    <span className="status-pill" data-tone={member.rate >= 80 ? 'success' : member.rate >= 50 ? 'info' : 'warning'}>
                      {member.rate}%
                    </span>
                  </div>
                </div>
                <ProgressMeter value={member.rate} label={`${member.name} completion`} />
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
