/**
 * Power Automate Email Sender
 * 
 * Sends emails via a Power Automate HTTP webhook that triggers
 * an Office 365 Outlook "Send an email (V2)" action.
 * 
 * The webhook expects: { to, subject, body (HTML) }
 */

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
  adminDb: FirebaseFirestore.Firestore,
  userId: string,
  recipientEmail: string,
  subject: string,
  body: string,
  metadata: Record<string, unknown> = {},
) {
  const now = new Date().toISOString()
  
  // Try sending the email immediately via Power Automate Webhook
  const sent = await sendEmailViaWebhook(recipientEmail, subject, body)
  
  const payload = {
    userId,
    recipientEmail,
    subject,
    body,
    status: sent ? 'SENT' : 'FAILED',
    metadata,
    createdAt: now,
    updatedAt: now,
    processedAt: sent ? now : null
  }

  // Save the result to Firestore for record-keeping
  await adminDb.collection('email_notifications').add(payload)
}
