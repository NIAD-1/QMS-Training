import { adminDb } from '@/lib/firebase-admin'

export type PowerAutomateEventStatus = 'QUEUED' | 'SENT' | 'FAILED'

type QueuePowerAutomateEventInput = {
  eventType: string
  payload: Record<string, unknown>
  idempotencyKey?: string
}

export async function queuePowerAutomateEvent({
  eventType,
  payload,
  idempotencyKey,
}: QueuePowerAutomateEventInput) {
  const now = new Date().toISOString()
  const eventPayload = {
    target: 'POWER_AUTOMATE',
    eventType,
    payload,
    status: 'QUEUED' satisfies PowerAutomateEventStatus,
    attempts: 0,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  }

  if (idempotencyKey) {
    await adminDb.collection('integration_events').doc(idempotencyKey).set(eventPayload, { merge: true })
    return idempotencyKey
  }

  const ref = await adminDb.collection('integration_events').add(eventPayload)
  return ref.id
}
