import Link from 'next/link'
import { requireRole } from '@/modules/auth/authorization'
import { getAnalyticsData } from '@/modules/reporting/repository'
import { StaffComplianceTable } from '@/components/reporting/staff-compliance-table'

export default async function StaffRecordsPage() {
  await requireRole(['ADMIN', 'SUPERVISOR', 'AUDITOR'])
  const analytics = await getAnalyticsData()

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <Link href="/reporting" style={{ display: 'inline-block', marginBottom: '0.35rem', color: '#0f6c4e', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none' }}>← All reports</Link>
          <p className="eyebrow">Reporting / Staff Records</p>
          <h2>Staff Training Records</h2>
        </div>
        <p className="header-copy">Search individual assignments, see course progress, and review assessment and certificate details.</p>
      </header>
      <StaffComplianceTable staffRecords={analytics.staffRecords} />
    </div>
  )
}
