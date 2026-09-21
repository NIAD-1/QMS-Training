import { requireRole } from '@/modules/auth/authorization'
import { prisma } from '@/lib/prisma'
import { formatDirectorateName } from '@/lib/constants/directorates'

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
    include: {
      actor: {
        select: {
          name: true,
          email: true,
          department: true,
        },
      },
    },
  })

  const logs = logsRaw.map((log: any) => ({
    id: log.id,
    actorUserId: log.actorUserId,
    actorName: log.actor?.name || null,
    actorEmail: log.actor?.email || null,
    actorDepartment: log.actor?.department || null,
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
            {logs.map((log: any) => {
              const actionUpper = (log.action || '').toUpperCase()
              const isSuccess = actionUpper.includes('COMPLETED') || actionUpper.includes('PASSED') || actionUpper.includes('ACTIVATED')
              const isWarning = actionUpper.includes('FAILED') || actionUpper.includes('REVOKED') || actionUpper.includes('INVALID')
              const tone = isSuccess ? 'success' : isWarning ? 'warning' : 'neutral'

              const watchSecs = log.metadata?.watchSeconds
              const score = log.metadata?.score

              return (
                <article key={log.id} className="admin-list-item" style={{ padding: '0.85rem 1.15rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <span className="status-pill" data-tone={tone} style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                          {log.action}
                        </span>
                        {log.actorName ? (
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                            {log.actorName} <span style={{ fontWeight: 400, color: '#64748b' }}>({log.actorEmail})</span>
                          </span>
                        ) : (
                          <span className="stage-meta">{log.entityType} · {log.entityId.substring(0, 8)}…</span>
                        )}
                        {(log.actorDepartment || log.metadata?.department) && (
                          <span style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#334155', padding: '0.1rem 0.45rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600 }}>
                            🏛️ {formatDirectorateName(log.actorDepartment || (log.metadata?.department as string))}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: '#64748b', flexWrap: 'wrap' }}>
                        <span>Target: {log.entityType}</span>
                        {watchSecs !== undefined && watchSecs !== null && (
                          <span style={{ color: '#0f5132', fontWeight: 600 }}>
                            ⏱️ Watched: {Math.floor(Number(watchSecs) / 60)}m {Number(watchSecs) % 60}s
                          </span>
                        )}
                        {score !== undefined && score !== null && (
                          <span style={{ color: Number(score) >= 80 ? '#059669' : '#d97706', fontWeight: 700 }}>
                            🎯 Score: {score}%
                          </span>
                        )}
                        {log.metadata?.inviteCode && (
                          <span>🏷️ Code: {String(log.metadata.inviteCode)}</span>
                        )}
                      </div>
                    </div>
                    <span className="stage-meta" style={{ whiteSpace: 'nowrap' }}>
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
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
