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
  let targetUserId = userId

  if (!targetUserId) {
    const user = await prisma.user.findUnique({
      where: { email: recipientEmail.toLowerCase().trim() },
    })
    targetUserId = user?.id
  }

  if (skipImmediateSend) {
    if (targetUserId) {
      await prisma.emailNotification.create({
        data: {
          userId: targetUserId,
          recipientEmail,
          subject,
          body,
          status: 'QUEUED',
          metadata: metadata ? (metadata as any) : undefined,
          sentAt: null,
        },
      })

      // Dispatch send in background without awaiting
      sendEmailViaWebhook(recipientEmail, subject, body).then(async (sent) => {
        if (sent && targetUserId) {
          await prisma.emailNotification.updateMany({
            where: { userId: targetUserId, recipientEmail, subject, status: 'QUEUED' },
            data: { status: 'SENT', sentAt: new Date() },
          }).catch(() => null)
        }
      }).catch(() => null)
    }

    return { success: true }
  }

  // Try sending immediately via Webhook if configured
  const sent = await sendEmailViaWebhook(recipientEmail, subject, body)

  if (targetUserId) {
    await prisma.emailNotification.create({
      data: {
        userId: targetUserId,
        recipientEmail,
        subject,
        body,
        status: sent ? 'SENT' : 'QUEUED',
        metadata: metadata ? (metadata as any) : undefined,
        sentAt: sent ? new Date() : null,
      },
    })
  }

  return { success: true }
}
