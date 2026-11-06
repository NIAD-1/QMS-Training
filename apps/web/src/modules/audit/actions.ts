import { prisma } from '@/lib/prisma'

type AuditLogParams = {
  action: string
  entityType: 'COURSE' | 'LESSON' | 'ASSESSMENT' | 'CERTIFICATE' | 'ASSIGNMENT' | 'USER' | 'AUTH' | 'TRAINING_SESSION'
  entityId: string
  actorUserId?: string | null
  metadata?: Record<string, unknown>
  ipAddress?: string | null
}

export async function logAuditAction({ action, entityType, entityId, actorUserId, metadata, ipAddress }: AuditLogParams) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entityType,
        entityId,
        actorUserId: actorUserId || null,
        metadata: metadata ? (metadata as any) : undefined,
        ipAddress: ipAddress || null,
      },
    })
  } catch (error) {
    console.error('Failed to write audit log:', error)
  }
}
