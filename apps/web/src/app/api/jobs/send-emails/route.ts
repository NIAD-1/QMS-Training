import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendEmailViaWebhook } from '@/lib/email-sender'

const MAX_JOBS_PER_RUN = 50

function isAuthorized(request: NextRequest) {
  const secret = process.env.JOB_SECRET || process.env.CRON_SECRET || 'qms_secure_job_secret_2026'
  const provided = request.headers.get('x-job-secret') || request.headers.get('authorization')?.replace('Bearer ', '')
  return Boolean(provided && provided === secret)
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const queuedEmails = await prisma.emailNotification.findMany({
    where: { status: 'QUEUED' },
    orderBy: { queuedAt: 'asc' },
    take: MAX_JOBS_PER_RUN,
  })

  let processed = 0
  let failed = 0

  for (const emailData of queuedEmails) {
    try {
      const success = await sendEmailViaWebhook(
        emailData.recipientEmail,
        emailData.subject,
        emailData.body
      )

      const now = new Date()

      if (success) {
        await prisma.emailNotification.update({
          where: { id: emailData.id },
          data: {
            status: 'SENT',
            sentAt: now,
          },
        })
        processed++
      } else {
        await prisma.emailNotification.update({
          where: { id: emailData.id },
          data: {
            status: 'FAILED',
            failureReason: 'Webhook rejected the request',
            failedAt: now,
          },
        })
        failed++
      }
    } catch (error) {
      await prisma.emailNotification.update({
        where: { id: emailData.id },
        data: {
          status: 'FAILED',
          failureReason: error instanceof Error ? error.message : 'Unknown error',
          failedAt: new Date(),
        },
      })
      failed++
    }
  }

  return NextResponse.json({
    message: 'Email queue processed',
    processed,
    failed,
    remainingQueueSize: queuedEmails.length,
  })
}
