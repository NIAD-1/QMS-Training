import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'
import { sendEmailViaWebhook } from '@/lib/email-sender'

const MAX_JOBS_PER_RUN = 50

function isAuthorized(request: NextRequest) {
  const secret = process.env.JOB_SECRET
  if (!secret) return true // Allow local testing if secret not set
  return request.headers.get('x-job-secret') === secret
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Find queued emails
  const snapshot = await adminDb
    .collection('email_notifications')
    .where('status', '==', 'QUEUED')
    .orderBy('createdAt', 'asc')
    .limit(MAX_JOBS_PER_RUN)
    .get()

  let processed = 0
  let failed = 0

  for (const doc of snapshot.docs) {
    const emailData = doc.data()
    
    try {
      const success = await sendEmailViaWebhook(
        emailData.recipientEmail,
        emailData.subject,
        emailData.body
      )

      if (success) {
        await doc.ref.update({
          status: 'SENT',
          processedAt: new Date().toISOString(),
        })
        processed++
      } else {
        await doc.ref.update({
          status: 'FAILED',
          error: 'Webhook rejected the request',
          processedAt: new Date().toISOString(),
        })
        failed++
      }
    } catch (error) {
      await doc.ref.update({
        status: 'FAILED',
        error: error instanceof Error ? error.message : 'Unknown error',
        processedAt: new Date().toISOString(),
      })
      failed++
    }
  }

  return NextResponse.json({
    message: 'Email queue processed',
    processed,
    failed,
    remainingQueueSize: snapshot.size
  })
}
