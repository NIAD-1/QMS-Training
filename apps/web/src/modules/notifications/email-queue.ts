import { prisma } from '@/lib/prisma'
import { sendEmailViaWebhook } from '@/lib/email-sender'

type QueueEmailNotificationInput = {
  recipientEmail: string
  subject: string
  body: string
  userId?: string
  metadata?: Record<string, unknown>
}

export async function queueEmailNotification({
  recipientEmail,
  subject,
  body,
  userId,
  metadata = {},
}: QueueEmailNotificationInput) {
  let targetUserId = userId

  if (!targetUserId) {
    const user = await prisma.user.findUnique({
      where: { email: recipientEmail.toLowerCase().trim() },
    })
    targetUserId = user?.id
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
