import { requireRole } from '@/modules/auth/authorization'
import { getAnalyticsData } from '@/modules/reporting/repository'
import { formatDirectorateName } from '@/lib/constants/directorates'
import { StaffComplianceTable } from '@/components/reporting/staff-compliance-table'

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
          Monitor training compliance across departments and track individual officer performance.
        </p>
      </header>

      <div className="dashboard-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        <div className="metric-card premium-tile-card" style={{ padding: '1.25rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.4rem 0' }}>Overall Completion</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 800, color: analytics.overallCompletionRate > 80 ? '#059669' : '#dc2626', margin: 0 }}>
            {analytics.overallCompletionRate}%
          </p>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Platform-wide curriculum</span>
        </div>
        <div className="metric-card premium-tile-card" style={{ padding: '1.25rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.4rem 0' }}>Average Test Score</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 800, color: analytics.overallAvgScore >= 80 ? '#059669' : analytics.overallAvgScore >= 70 ? '#d97706' : '#dc2626', margin: 0 }}>
            {analytics.overallAvgScore}%
          </p>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Across all assessments</span>
        </div>
        <div className="metric-card premium-tile-card" style={{ padding: '1.25rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.4rem 0' }}>Tests Submitted</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            {analytics.totalAssessmentsTaken}
          </p>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Pre-Tests & Post-Tests</span>
        </div>
        <div className="metric-card premium-tile-card" style={{ padding: '1.25rem', borderRadius: '12px', background: 'white', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.4rem 0' }}>Staff Enrolled</h3>
          <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            {analytics.activeUsers}
          </p>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Active platform officers</span>
        </div>
      </div>

      <div className="reporting-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1.25rem' }}>
        {/* Department Compliance & Test Scores */}
        <section className="feature-panel">
          <div style={{ padding: '1.5rem', borderBottom: '1px solid #f1f5f9' }}>
            <p className="panel-label">Compliance & Performance</p>
            <h3 style={{ margin: 0 }}>By Directorate</h3>
          </div>
          <div className="admin-list compact-list" style={{ maxHeight: '32rem', overflowY: 'auto' }}>
            {analytics.departmentStats.map((dept) => (
              <article key={dept.department} className="admin-list-item" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 200px' }}>
                  <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem', color: '#0f172a', fontWeight: 700 }}>{formatDirectorateName(dept.department)}</h4>
                  <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.78rem', color: '#64748b', flexWrap: 'wrap' }}>
                    <span>{dept.users} {dept.users === 1 ? 'staff member' : 'staff members'}</span>
                    <span>{dept.totalAttempts} Assessment{dept.totalAttempts !== 1 ? 's' : ''}</span>
                    {dept.totalAttempts > 0 && (
                      <span style={{ color: dept.avgScore >= 80 ? '#059669' : '#d97706', fontWeight: 600 }}>
                        Average test score: {dept.avgScore}%
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ display: 'block', fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>{dept.rate}%</span>
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{dept.completed}/{dept.total} finished</span>
                  </div>
                  <div style={{ width: '45px', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${dept.rate}%`, background: dept.rate > 80 ? '#059669' : dept.rate > 50 ? '#d97706' : '#dc2626' }}></div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Course Completion Rates */}
        <section className="feature-panel">
          <div style={{ padding: '1.5rem', borderBottom: '1px solid #f1f5f9' }}>
            <p className="panel-label">Course Milestones</p>
            <h3 style={{ margin: 0 }}>By Course</h3>
          </div>
          <div className="admin-list compact-list" style={{ maxHeight: '24rem', overflowY: 'auto' }}>
            {analytics.courseStats.length === 0 ? (
              <p style={{ margin: 0, padding: '1.25rem', color: '#64748b' }}>Course progress will appear here once published courses have staff assignments.</p>
            ) : analytics.courseStats.map((course) => (
              <article key={course.code} className="admin-list-item" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div>
                  <span className="status-pill" data-tone="neutral" style={{ fontSize: '0.7rem', marginBottom: '0.3rem', display: 'inline-block' }}>{course.code}</span>
                  <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{course.title}</h4>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ display: 'block', fontWeight: 700, color: '#0f172a' }}>{course.rate}% complete</span>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{course.completed} of {course.assigned} staff assignments</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Staff Individual Compliance & Audit Table */}
      <StaffComplianceTable staffRecords={analytics.staffRecords} />
    </div>
  )
}
