/**
 * One-time script: Send platform migration notification to all active users.
 * 
 * This sends:
 *   1. An in-app notification (visible in the notification bell)
 *   2. An email notification (queued for delivery)
 *
 * Usage:
 *   npx tsx apps/web/scripts/send-migration-notice.ts
 * 
 * Requires DATABASE_URL to be set in environment.
 */

import { PrismaClient } from '@prisma/client'
import { platformMigrationTemplate } from '../src/lib/email-templates.js'

const prisma = new PrismaClient()

const NEW_PORTAL_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://nafdac-qms-academy.vercel.app'

const NOTIFICATION_TITLE = '🔄 Platform Migration — Your Data is Safe'
const NOTIFICATION_BODY = 
  'The NAFDAC QMS Academy has been migrated to a new, faster hosting platform. ' +
  'All your training records, certificates, assessment scores, and course progress are fully intact. ' +
  'No action is required — simply continue your learning as usual. ' +
  'If you experience any issues, please contact qms.office@nafdac.gov.ng.'

const EMAIL_SUBJECT = 'Important Update: NAFDAC QMS Academy Has Moved'

async function main() {
  console.log('═══════════════════════════════════════════════════')
  console.log('  NAFDAC QMS Academy — Platform Migration Notice  ')
  console.log('═══════════════════════════════════════════════════')
  console.log(`  New Portal URL: ${NEW_PORTAL_URL}`)
  console.log('')

  // 1. Fetch all active users
  const users = await prisma.user.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
  })

  console.log(`Found ${users.length} active user(s).\n`)

  if (users.length === 0) {
    console.log('No active users found. Exiting.')
    return
  }

  let inAppSuccess = 0
  let emailQueued = 0
  let errors = 0

  for (const user of users) {
    try {
      // 2. Create in-app notification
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

      // 3. Queue email notification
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

      console.log(`  ✅ ${user.name} (${user.email})`)
    } catch (err) {
      errors++
      console.error(`  ❌ Failed for ${user.name} (${user.email}):`, err)
    }
  }

  console.log('\n═══════════════════════════════════════════════════')
  console.log('  Summary')
  console.log('═══════════════════════════════════════════════════')
  console.log(`  In-app notifications sent: ${inAppSuccess}/${users.length}`)
  console.log(`  Emails queued:             ${emailQueued}/${users.length}`)
  if (errors > 0) {
    console.log(`  Errors:                    ${errors}`)
  }
  console.log('')
  console.log('  ℹ️  Queued emails will be delivered when the')
  console.log('     /api/jobs/send-emails endpoint is triggered,')
  console.log('     or when email config (SMTP/webhook) is active.')
  console.log('═══════════════════════════════════════════════════')
}

main()
  .catch((err) => {
    console.error('Fatal error:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
