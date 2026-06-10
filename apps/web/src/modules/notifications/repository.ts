import { adminDb } from '@/lib/firebase-admin'

import type { InAppNotification, NotificationTone } from './types'

type CreateNotificationInput = {
  userId: string
  title: string
  body: string
  href?: string | null
  tone?: NotificationTone
  metadata?: Record<string, unknown> | null
  idempotencyKey?: string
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
  const now = new Date().toISOString()
  const payload = {
    userId,
    title,
    body,
    href,
    tone,
    metadata,
    readAt: null,
    createdAt: now,
  }

  if (idempotencyKey) {
    await adminDb.collection('notifications').doc(idempotencyKey).set(payload, { merge: true })
    return idempotencyKey
  }

  const ref = await adminDb.collection('notifications').add(payload)
  return ref.id
}

export async function getNotificationsForUser(userId: string, limit = 20): Promise<InAppNotification[]> {
  const snapshot = await adminDb
    .collection('notifications')
    .where('userId', '==', userId)
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as InAppNotification)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
}

export async function getUnreadNotificationCount(userId: string) {
  const snapshot = await adminDb
    .collection('notifications')
    .where('userId', '==', userId)
    .where('readAt', '==', null)
    .get()

  return snapshot.size
}

export async function markNotificationRead(notificationId: string, userId: string) {
  const doc = await adminDb.collection('notifications').doc(notificationId).get()

  if (!doc.exists || doc.data()?.userId !== userId) {
    return false
  }

  await doc.ref.update({
    readAt: new Date().toISOString(),
  })

  return true
}

export async function markAllNotificationsRead(userId: string) {
  const snapshot = await adminDb
    .collection('notifications')
    .where('userId', '==', userId)
    .where('readAt', '==', null)
    .get()

  const now = new Date().toISOString()
  const batch = adminDb.batch()

  snapshot.docs.forEach((doc) => {
    batch.update(doc.ref, { readAt: now })
  })

  await batch.commit()
  return snapshot.size
}
