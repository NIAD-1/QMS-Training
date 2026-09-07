import { prisma } from '@/lib/prisma'

const WEBHOOK_URL = process.env.POWER_AUTOMATE_EMAIL_WEBHOOK_URL

export async function sendEmailViaWebhook(
  to: string,
  subject: string,
  htmlBody: string,
): Promise<boolean> {
  if (!WEBHOOK_URL) {
    console.warn('[Email] POWER_AUTOMATE_EMAIL_WEBHOOK_URL not configured — email skipped')
    return false
  }

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, body: htmlBody }),
      signal: AbortSignal.timeout(3500),
    })

    if (!response.ok) {
      console.error(`[Email] Webhook returned ${response.status}: ${await response.text().catch(() => '')}`)
      return false
    }

    return true
  } catch (error) {
    console.error('[Email] Failed to call Power Automate webhook:', error)
    return false
  }
}

export async function queueEmailNotification(
  userId: string,
  recipientEmail: string,
  subject: string,
  body: string,
  metadata: Record<string, unknown> = {},
) {
  const sent = await sendEmailViaWebhook(recipientEmail, subject, body)

  await prisma.emailNotification.create({
    data: {
      userId,
      recipientEmail,
      subject,
      body,
      status: sent ? 'SENT' : 'QUEUED',
      metadata: metadata ? (metadata as any) : undefined,
      sentAt: sent ? new Date() : null,
    },
  })
}
