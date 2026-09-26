import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/modules/auth/session'
import { platformMigrationTemplate } from '@/lib/email-templates'

const NEW_PORTAL_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://nafdac-qms-academy.vercel.app'

const NOTIFICATION_TITLE = '🔄 Platform Migration — Your Data is Safe'
const NOTIFICATION_BODY =
  'The NAFDAC QMS Academy has been migrated to a new, faster hosting platform. ' +
  'All your training records, certificates, assessment scores, and course progress are fully intact. ' +
  'No action is required — simply continue your learning as usual. ' +
  'If you experience any issues, please contact qms.office@nafdac.gov.ng.'

const EMAIL_SUBJECT = 'Important Update: NAFDAC QMS Academy Has Moved'

export async function POST() {
  // Only ADMIN users can trigger this
  const currentUser = await getCurrentUser()
  if (!currentUser || currentUser.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized — admin access required' }, { status: 401 })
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
  let emailQueued = 0
  let errors = 0
  const errorDetails: string[] = []

  for (const user of users) {
    try {
      // Create in-app notification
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

      // Queue email notification
      const emailHtml = platformMigrationTemplate(user.name, NEW_PORTAL_URL)
      await prisma.emailNotification.create({
        data: {
          userId: user.id,
          recipientEmail: user.email.trim().toLowerCase(),
          subject: EMAIL_SUBJECT,
          body: emailHtml,
          status: 'QUEUED',
          metadata: { type: 'platform_migration' },
        },
      })
      emailQueued++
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
      emailsQueued: emailQueued,
      errors,
      errorDetails: errorDetails.length > 0 ? errorDetails : undefined,
    },
    message: `Migration notice sent to ${inAppSuccess} users. ${emailQueued} emails queued for delivery.`,
  })
}
