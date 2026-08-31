import { requireRole } from '@/modules/auth/authorization'
import { prisma } from '@/lib/prisma'

type AuditEntry = {
  id: string
  actorUserId: string | null
  action: string
  entityType: string
  entityId: string
  metadata: Record<string, unknown> | null
  createdAt: string
}

export default async function AuditPage() {
  await requireRole(['ADMIN', 'AUDITOR'])

  const logsRaw = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  const logs: AuditEntry[] = logsRaw.map((log) => ({
    id: log.id,
    actorUserId: log.actorUserId,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    metadata: (log.metadata as Record<string, unknown>) || null,
    createdAt: log.createdAt ? log.createdAt.toISOString() : new Date().toISOString(),
  }))

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Audit</p>
          <h2>Audit Trail</h2>
        </div>
        <p className="header-copy">
          Compliance evidence, action history, and verification records for all training activities.
        </p>
        <div style={{ marginTop: '1rem' }}>
          <a href="/audit/assessments" className="button-secondary" style={{ padding: '0.4rem 1rem' }}>
            View Assessment Evidence →
          </a>
        </div>
      </header>

      {logs.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Records</p>
          <h3>No audit records yet</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
            Activity records will appear here as users interact with the training platform.
          </p>
        </section>
      ) : (
        <section className="feature-panel">
          <div>
            <p className="panel-label">Activity Log</p>
            <h3>Recent {logs.length} actions</h3>
          </div>
          <div className="admin-list compact-list">
            {logs.map((log) => (
              <article key={log.id} className="admin-list-item" style={{ padding: '0.8rem 1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className="status-pill" data-tone="neutral" style={{ fontSize: '0.72rem' }}>
                      {log.action}
                    </span>
                    <span className="stage-meta">
                      {log.entityType} · {log.entityId.substring(0, 8)}…
                    </span>
                  </div>
                  <span className="stage-meta">
                    {new Date(log.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
