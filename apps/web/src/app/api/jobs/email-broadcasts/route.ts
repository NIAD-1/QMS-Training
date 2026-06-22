import { NextRequest, NextResponse } from 'next/server'

import { adminDb } from '@/lib/firebase-admin'

const MAX_JOBS_PER_RUN = 5
const BATCH_LIMIT = 400

function isAuthorized(request: NextRequest) {
  const secret = process.env.JOB_SECRET
  if (!secret) return true
  return request.headers.get('x-job-secret') === secret
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = []
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }
  return chunks
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const jobsSnapshot = await adminDb
    .collection('email_broadcast_jobs')
    .where('status', '==', 'QUEUED')
    .limit(MAX_JOBS_PER_RUN)
    .get()

  let processedJobs = 0
  let queuedNotifications = 0

  for (const jobDoc of jobsSnapshot.docs) {
    const job = jobDoc.data()
    let jobQueuedNotifications = 0

    if (job.type !== 'live_training_recording' || !job.sessionId) {
      await jobDoc.ref.update({
        status: 'FAILED',
        error: 'Unsupported broadcast job type.',
        updatedAt: new Date().toISOString(),
      })
      continue
    }

    const registrations = await adminDb
      .collection('training_registrations')
      .where('sessionId', '==', job.sessionId)
      .get()

    const userRefs = registrations.docs
      .map((registration) => registration.data().userId as string | undefined)
      .filter((userId): userId is string => Boolean(userId))
      .map((userId) => adminDb.collection('users').doc(userId))

    const userDocs = userRefs.length > 0 ? await adminDb.getAll(...userRefs) : []
    const now = new Date().toISOString()

    for (const docs of chunk(userDocs, BATCH_LIMIT)) {
      const batch = adminDb.batch()

      docs.forEach((userDoc) => {
        if (!userDoc.exists) return

        const user = userDoc.data()
        const email = user?.email as string | undefined

        if (!email) return

        const notificationRef = adminDb
          .collection('email_notifications')
          .doc(`${jobDoc.id}_${userDoc.id}`)
        const inAppNotificationRef = adminDb
          .collection('notifications')
          .doc(`${jobDoc.id}_${userDoc.id}`)

        batch.set(notificationRef, {
          userId: userDoc.id,
          recipientEmail: email,
          subject: job.subject,
          body: `Hello ${user?.name ?? 'Learner'},\n\n${job.bodyTemplate}\n${job.recordingUrl ? `Recording link: ${job.recordingUrl}\n` : ''}\nOpen the course page to review the session replay and complete any remaining training actions.`,
          status: 'QUEUED',
          metadata: {
            type: job.type,
            sessionId: job.sessionId,
            courseId: job.courseId,
          },
          createdAt: now,
          updatedAt: now,
        }, { merge: true })

        batch.set(inAppNotificationRef, {
          userId: userDoc.id,
          title: job.subject,
          body: `${job.bodyTemplate} Open the course page to review the replay.`,
          href: job.courseId ? `/courses/${job.courseId}` : '/courses',
          tone: 'SUCCESS',
          readAt: null,
          metadata: {
            type: job.type,
            sessionId: job.sessionId,
            courseId: job.courseId,
            recordingUrl: job.recordingUrl ?? null,
          },
          createdAt: now,
        }, { merge: true })

        queuedNotifications++
        jobQueuedNotifications++
      })

      await batch.commit()
    }

    await jobDoc.ref.update({
      status: 'PROCESSED',
      processedAt: now,
      updatedAt: now,
      queuedNotifications: jobQueuedNotifications,
    })

    processedJobs++
  }

  return NextResponse.json({
    processedJobs,
    queuedNotifications,
  })
}
