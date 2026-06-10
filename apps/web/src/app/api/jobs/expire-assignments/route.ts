import { NextRequest, NextResponse } from 'next/server'

import { adminDb } from '@/lib/firebase-admin'

const BATCH_LIMIT = 400

function isAuthorized(request: NextRequest) {
  const secret = process.env.JOB_SECRET
  if (!secret) return true
  return request.headers.get('x-job-secret') === secret
}

function dueTimestamp(dateStr: string | null) {
  if (!dateStr) return null
  const date = dateStr.length === 10 ? new Date(`${dateStr}T23:59:59.999`) : new Date(dateStr)
  const timestamp = date.getTime()
  return Number.isNaN(timestamp) ? null : timestamp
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

  const snapshot = await adminDb
    .collection('assignments')
    .where('status', 'in', ['ASSIGNED', 'IN_PROGRESS'])
    .get()

  const now = new Date().toISOString()
  const expiredAssignments = snapshot.docs.filter((doc) => {
    const dueAt = doc.data().dueAt as string | null | undefined
    const dueTime = dueTimestamp(dueAt ?? null)
    return dueTime !== null && Date.now() > dueTime
  })

  for (const docs of chunk(expiredAssignments, BATCH_LIMIT)) {
    const batch = adminDb.batch()

    docs.forEach((doc) => {
      const assignment = doc.data()

      batch.update(doc.ref, {
        status: 'OVERDUE',
        updatedAt: now,
      })

      if (assignment.userId) {
        const notificationRef = adminDb
          .collection('notifications')
          .doc(`overdue_assignment_${doc.id}`)

        batch.set(notificationRef, {
          userId: assignment.userId,
          title: 'Training window closed',
          body: 'A course assignment passed its completion window and has been recorded as overdue.',
          href: '/notifications',
          tone: 'WARNING',
          readAt: null,
          metadata: {
            type: 'assignment_overdue',
            assignmentId: doc.id,
            courseId: assignment.courseId ?? null,
          },
          createdAt: now,
        }, { merge: true })
      }
    })

    await batch.commit()
  }

  return NextResponse.json({
    expiredAssignments: expiredAssignments.length,
  })
}
