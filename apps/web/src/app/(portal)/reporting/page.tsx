import Link from 'next/link'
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
          <h2>Training reports</h2>
        </div>
        <p className="header-copy">
          Choose a report to review directorate performance or follow up on individual staff training.
        </p>
      </header>

      <section aria-label="Training overview" className="dashboard-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
        <OverviewMetric label="Course completion" value={`${analytics.overallCompletionRate}%`} detail="Across assigned courses" />
        <OverviewMetric label="Average test score" value={`${analytics.overallAvgScore}%`} detail={`${analytics.totalAssessmentsTaken} tests submitted`} />
        <OverviewMetric label="Active staff" value={String(analytics.activeUsers)} detail="Registered Academy users" />
      </section>

      <section aria-label="Choose a report" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1.25rem' }}>
        <ReportLinkCard
          href="/reporting/compliance"
          eyebrow="Directorate and course view"
          title="Compliance & Performance"
          description="Compare completion, assessment scores and training status across directorates and courses. Includes filters, a status chart and a summary table."
          action="Open compliance report"
        />
        <ReportLinkCard
          href="/reporting/records"
          eyebrow="Individual follow-up"
          title="Staff Records"
          description="Find a staff member’s course assignments, progress, test results and certificate information. Search and filter the records."
          action="Open staff records"
        />
      </section>
    </div>
  )
}

function OverviewMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="metric-card premium-tile-card" style={{ padding: '1.15rem 1.25rem', borderRadius: '12px', background: '#fff', border: '1px solid #e2e8f0' }}>
      <h3 style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600, margin: '0 0 0.45rem' }}>{label}</h3>
      <p style={{ fontSize: '1.8rem', fontWeight: 750, color: '#123d2b', margin: 0 }}>{value}</p>
      <span style={{ fontSize: '0.76rem', color: '#64748b' }}>{detail}</span>
    </article>
  )
}

function ReportLinkCard({ href, eyebrow, title, description, action }: {
  href: string
  eyebrow: string
  title: string
  description: string
  action: string
}) {
  return (
    <Link href={href} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.75rem', minHeight: '220px', padding: '1.5rem', border: '1px solid #dce8e1', borderRadius: '14px', background: '#fff', color: 'inherit', textDecoration: 'none', boxShadow: '0 3px 12px rgba(15, 23, 42, 0.04)' }}>
      <span style={{ color: '#0f6c4e', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{eyebrow}</span>
      <h3 style={{ margin: 0, color: '#15251d', fontSize: '1.2rem' }}>{title}</h3>
      <p style={{ margin: 0, color: '#5b6b62', fontSize: '0.92rem', lineHeight: 1.6 }}>{description}</p>
      <span style={{ marginTop: 'auto', paddingTop: '0.4rem', color: '#0f6c4e', fontSize: '0.9rem', fontWeight: 700 }}>{action} →</span>
    </Link>
  )
}
