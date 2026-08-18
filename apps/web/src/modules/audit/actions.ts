import { prisma } from '@/lib/prisma'

type AuditLogParams = {
  action: string
  entityType: 'COURSE' | 'LESSON' | 'ASSESSMENT' | 'CERTIFICATE' | 'ASSIGNMENT' | 'USER'
  entityId: string
  actorUserId: string
  metadata?: Record<string, unknown>
}

export async function logAuditAction({ action, entityType, entityId, actorUserId, metadata }: AuditLogParams) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType,
        entityId,
        actorUserId,
        metadata: metadata ? (metadata as any) : undefined,
      },
    })
  } catch (error) {
    console.error('Failed to write audit log:', error)
  }
}
