import { requireRole } from '@/modules/auth/authorization'
import { getAnalyticsData } from '@/modules/reporting/repository'

export default async function ReportingPage() {
  await requireRole(['ADMIN', 'SUPERVISOR', 'AUDITOR'])
  const analytics = await getAnalyticsData()

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Reporting</p>
          <h2>Compliance Dashboard</h2>
        </div>
        <p className="header-copy">
          Monitor training compliance across departments and track course completion rates.
        </p>
      </header>

      <div className="dashboard-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="metric-card premium-tile-card" style={{ padding: '1.5rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Overall Completion</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 800, color: analytics.overallCompletionRate > 80 ? '#059669' : '#dc2626', margin: 0 }}>
            {analytics.overallCompletionRate}%
          </p>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Platform-wide average</span>
        </div>
        <div className="metric-card premium-tile-card" style={{ padding: '1.5rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Active Assignments</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            {analytics.totalAssignments - analytics.completedAssignments}
          </p>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Pending completion</span>
        </div>
        <div className="metric-card premium-tile-card" style={{ padding: '1.5rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Staff Enrolled</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            {analytics.activeUsers}
          </p>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Active users</span>
        </div>
      </div>

      <div className="reporting-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Department Compliance */}
        <section className="feature-panel">
          <div style={{ padding: '1.5rem' }}>
            <p className="panel-label">Compliance</p>
            <h3>By Department</h3>
          </div>
          <div className="admin-list compact-list">
            {analytics.departmentStats.map((dept) => (
              <article key={dept.department} className="admin-list-item" style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '1rem' }}>{dept.department}</h4>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{dept.users} staff members</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ display: 'block', fontWeight: 700, color: '#0f172a' }}>{dept.rate}%</span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{dept.completed}/{dept.total} assigned</span>
                  </div>
                  <div style={{ width: '40px', height: '4px', background: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${dept.rate}%`, background: dept.rate > 80 ? '#059669' : dept.rate > 50 ? '#d97706' : '#dc2626' }}></div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Course Completion Rates */}
        <section className="feature-panel">
          <div style={{ padding: '1.5rem' }}>
            <p className="panel-label">Performance</p>
            <h3>By Course</h3>
          </div>
          <div className="admin-list compact-list">
            {analytics.courseStats.map((course) => (
              <article key={course.code} className="admin-list-item" style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className="status-pill" data-tone="neutral" style={{ fontSize: '0.7rem', marginBottom: '0.3rem', display: 'inline-block' }}>{course.code}</span>
                  <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{course.title}</h4>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ display: 'block', fontWeight: 700, color: '#0f172a' }}>{course.rate}%</span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{course.completed}/{course.assigned} completed</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
