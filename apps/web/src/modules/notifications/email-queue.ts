import { prisma } from '@/lib/prisma'
import { sendEmailViaWebhook } from '@/lib/email-sender'

type QueueEmailNotificationInput = {
  recipientEmail: string
  subject: string
  body: string
  userId?: string
  metadata?: Record<string, unknown>
  skipImmediateSend?: boolean
}

export async function queueEmailNotification({
  recipientEmail,
  subject,
  body,
  userId,
  metadata = {},
  skipImmediateSend = false,
}: QueueEmailNotificationInput) {
  const cleanEmail = recipientEmail.trim().toLowerCase()
  let targetUserId = userId

  if (!targetUserId) {
    const user = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
    })
    targetUserId = user?.id
  }

  // Create queued record in database immediately (durable, non-blocking)
  let recordId: string | undefined
  if (targetUserId) {
    try {
      const record = await prisma.emailNotification.create({
        data: {
          userId: targetUserId,
          recipientEmail: cleanEmail,
          subject,
          body,
          status: 'QUEUED',
          metadata: metadata ? (metadata as any) : undefined,
          sentAt: null,
        },
      })
      recordId = record.id
    } catch (err) {
      console.warn('[queueEmailNotification] Non-critical: Failed to insert emailNotification record:', err)
    }
  }

  // Dispatch email sending in the background without blocking the user request
  const dispatchPromise = sendEmailViaWebhook(cleanEmail, subject, body)
    .then(async (sent) => {
      if (sent && recordId) {
        await prisma.emailNotification
          .update({
            where: { id: recordId },
            data: { status: 'SENT', sentAt: new Date() },
          })
          .catch(() => null)
      }
    })
    .catch((err) => {
      console.warn('[queueEmailNotification] Background email dispatch error:', err)
    })

  // Only block if explicitly mandated via environment configuration
  if (!skipImmediateSend && process.env.WAIT_FOR_EMAIL_DISPATCH === 'true') {
    await dispatchPromise
  }

  return { success: true }
}
