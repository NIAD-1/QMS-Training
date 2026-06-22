import { adminDb } from '@/lib/firebase-admin'

type AuditLogParams = {
  action: string
  entityType: 'COURSE' | 'LESSON' | 'ASSESSMENT' | 'CERTIFICATE' | 'ASSIGNMENT' | 'USER'
  entityId: string
  actorUserId: string
  metadata?: Record<string, unknown>
}

export async function logAuditAction({ action, entityType, entityId, actorUserId, metadata }: AuditLogParams) {
  try {
    await adminDb.collection('audit_logs').add({
      action,
      entityType,
      entityId,
      actorUserId,
      metadata: metadata || null,
      createdAt: new Date().toISOString()
    })
  } catch (error) {
    console.error('Failed to write audit log:', error)
  }
}
