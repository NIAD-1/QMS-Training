import nodemailer from 'nodemailer'
import { prisma } from '@/lib/prisma'

const WEBHOOK_URL = process.env.POWER_AUTOMATE_EMAIL_WEBHOOK_URL
const SMTP_HOST = process.env.SMTP_HOST || process.env.EMAIL_SERVER_HOST
const SMTP_PORT = Number(process.env.SMTP_PORT || process.env.EMAIL_SERVER_PORT || 587)
const SMTP_USER = process.env.SMTP_USER || process.env.EMAIL_SERVER_USER
const SMTP_PASS = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || process.env.EMAIL_SERVER_PASSWORD
const SMTP_FROM = process.env.SMTP_FROM || process.env.EMAIL_FROM || '"NAFDAC QMS Academy" <qms.office@nafdac.gov.ng>'

let smtpTransporter: nodemailer.Transporter | null = null

function getSmtpTransporter(): nodemailer.Transporter | null {
  if (smtpTransporter) return smtpTransporter
  if (!SMTP_HOST || !SMTP_USER) return null

  smtpTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465 || process.env.SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  })
  return smtpTransporter
}

export async function sendEmail(
  to: string,
  subject: string,
  htmlBody: string,
): Promise<boolean> {
  // 1. Try Power Automate Webhook if configured
  if (WEBHOOK_URL) {
    try {
      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, body: htmlBody }),
        signal: AbortSignal.timeout(4000),
      })

      if (response.ok) {
        console.log(`[Email] Successfully delivered via Power Automate to ${to}`)
        return true
      }
      console.warn(`[Email] Webhook returned ${response.status}: ${await response.text().catch(() => '')}`)
    } catch (error) {
      console.error('[Email] Failed to call Power Automate webhook:', error)
    }
  }

  // 2. Try SMTP via Nodemailer if configured
  const transporter = getSmtpTransporter()
  if (transporter) {
    try {
      await transporter.sendMail({
        from: SMTP_FROM,
        to,
        subject,
        html: htmlBody,
      })
      console.log(`[Email] Successfully delivered via SMTP to ${to}`)
      return true
    } catch (smtpErr) {
      console.error('[Email] Failed to send via SMTP:', smtpErr)
    }
  }

  // 3. Fallback / Dev environment notice
  if (!WEBHOOK_URL && !transporter) {
    console.log(`[Email Mock/Dev] Email simulated to: ${to} | Subject: "${subject}"`)
  }

  return false
}

export const sendEmailViaWebhook = sendEmail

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
