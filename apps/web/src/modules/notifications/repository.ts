import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import type { InAppNotification, NotificationTone } from './types'

function toDeterministicUuid(str: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (uuidRegex.test(str)) return str
  const hash = crypto.createHash('md5').update(str).digest('hex')
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

type CreateNotificationInput = {
  userId: string
  title: string
  body: string
  href?: string | null
  tone?: NotificationTone
  metadata?: Record<string, unknown> | null
  idempotencyKey?: string
}

function mapNotification(n: any): InAppNotification {
  return {
    id: n.id,
    userId: n.userId,
    title: n.title,
    body: n.body,
    href: n.href,
    tone: (n.tone as NotificationTone) || 'INFO',
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt ? n.createdAt.toISOString() : new Date().toISOString(),
    metadata: (n.metadata as Record<string, unknown>) || null,
  }
}

export async function createNotification({
  userId,
  title,
  body,
  href = null,
  tone = 'INFO',
  metadata = null,
  idempotencyKey,
}: CreateNotificationInput) {
  const targetId = idempotencyKey ? toDeterministicUuid(idempotencyKey) : undefined

  if (targetId) {
    try {
      const existing = await prisma.notification.findUnique({
        where: { id: targetId },
      })
      if (existing) return existing.id
    } catch {
      // Continue to create
    }
  }

  try {
    const created = await prisma.notification.create({
      data: {
        ...(targetId ? { id: targetId } : {}),
        userId,
        title,
        body,
        href,
        tone,
        metadata: metadata ? (metadata as any) : undefined,
      },
    })
    return created.id
  } catch (err: any) {
    // If unique constraint violation on id, return existing id
    if (err?.code === 'P2002' && targetId) {
      return targetId
    }
    console.error('[createNotification] Error:', err)
    return null
  }
}

export async function getNotificationsForUser(userId: string, limit = 20): Promise<InAppNotification[]> {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  return notifications.map(mapNotification)
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({
    where: {
      userId,
      readAt: null,
    },
  })
}

export async function markNotificationRead(notificationId: string, userId: string): Promise<boolean> {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  })

  if (!existing) return false

  await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  })

  return true
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  })

  return result.count
}
