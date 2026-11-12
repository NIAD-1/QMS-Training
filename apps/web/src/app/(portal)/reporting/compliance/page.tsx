import Link from 'next/link'
import { requireRole } from '@/modules/auth/authorization'
import { getAnalyticsData } from '@/modules/reporting/repository'
import { CompliancePerformanceView } from '@/components/reporting/compliance-performance-view'

export default async function CompliancePerformancePage() {
  await requireRole(['ADMIN', 'SUPERVISOR', 'AUDITOR'])
  const analytics = await getAnalyticsData()

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <Link href="/reporting" style={{ display: 'inline-block', marginBottom: '0.35rem', color: '#0f6c4e', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none' }}>← All reports</Link>
          <p className="eyebrow">Reporting / Compliance &amp; Performance</p>
          <h2>Compliance &amp; Performance</h2>
        </div>
        <p className="header-copy">Filter by directorate and course to compare completion and assessment results.</p>
      </header>
      <CompliancePerformanceView staffRecords={analytics.staffRecords} />
    </div>
  )
}
