import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendEmail } from '@/lib/email-sender'
import { platformMigrationTemplate } from '@/lib/email-templates'
import { verifyJobAuthorization } from '@/lib/job-auth'

const NEW_PORTAL_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'

const NOTIFICATION_TITLE = 'Platform Update: Institutional Data Retained'
const NOTIFICATION_BODY =
  'The NAFDAC QMS Academy infrastructure has been upgraded. ' +
  'All training records, certificates, assessment scores, and course progress are fully intact. ' +
  'No action is required; please continue your training as scheduled. ' +
  'For technical assistance, contact the ICT Directorate or qms.office@nafdac.gov.ng.'

const EMAIL_SUBJECT = 'Important Notice: NAFDAC QMS Academy Platform Update'

export async function POST(req: NextRequest) {
  // Protected by CRON_SECRET or ADMIN role
  const authorized = await verifyJobAuthorization(req)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized: CRON_SECRET or ADMIN access required' }, { status: 401 })
  }

  // Prevent duplicate runs — check if migration notifications already sent
  const existingNotification = await prisma.notification.findFirst({
    where: {
      title: NOTIFICATION_TITLE,
    },
  })

  if (existingNotification) {
    return NextResponse.json({
      error: 'Migration notifications have already been sent. This is a one-time action.',
      alreadySentAt: existingNotification.createdAt,
    }, { status: 409 })
  }

  // Fetch all active users
  const users = await prisma.user.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
  })

  let inAppSuccess = 0
  let emailsSent = 0
  let emailsFailed = 0
  let errors = 0
  const errorDetails: string[] = []

  for (const user of users) {
    try {
      // 1. Create in-app notification
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: NOTIFICATION_TITLE,
          body: NOTIFICATION_BODY,
          href: '/dashboard',
          tone: 'INFO',
          metadata: { type: 'platform_migration', portalUrl: NEW_PORTAL_URL },
        },
      })
      inAppSuccess++

      // 2. Send email via Power Automate webhook (or SMTP fallback)
      const cleanEmail = user.email.trim().toLowerCase()
      const emailHtml = platformMigrationTemplate(user.name, NEW_PORTAL_URL)
      const sent = await sendEmail(cleanEmail, EMAIL_SUBJECT, emailHtml)

      // 3. Record in email_notifications table
      await prisma.emailNotification.create({
        data: {
          userId: user.id,
          recipientEmail: cleanEmail,
          subject: EMAIL_SUBJECT,
          body: emailHtml,
          status: sent ? 'SENT' : 'QUEUED',
          metadata: { type: 'platform_migration' },
          sentAt: sent ? new Date() : null,
        },
      })

      if (sent) {
        emailsSent++
      } else {
        emailsFailed++
      }
    } catch (err) {
      errors++
      errorDetails.push(`${user.email}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  return NextResponse.json({
    success: true,
    summary: {
      totalUsers: users.length,
      inAppNotificationsSent: inAppSuccess,
      emailsSent,
      emailsFailed,
      errors,
      errorDetails: errorDetails.length > 0 ? errorDetails : undefined,
    },
    message: `Migration notice sent to ${inAppSuccess} users. ${emailsSent} emails delivered via Power Automate, ${emailsFailed} queued for retry.`,
  })
}
