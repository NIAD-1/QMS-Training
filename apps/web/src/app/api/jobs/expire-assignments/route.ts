import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

function isAuthorized(request: NextRequest) {
  const secret = process.env.JOB_SECRET || process.env.CRON_SECRET
  if (!secret) return false
  const provided = request.headers.get('x-job-secret') || request.headers.get('authorization')?.replace('Bearer ', '')
  return Boolean(provided && provided === secret)
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()

  const result = await prisma.courseAssignment.updateMany({
    where: {
      status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
      dueAt: { lt: now },
    },
    data: {
      status: 'OVERDUE',
    },
  })

  return NextResponse.json({
    expiredAssignments: result.count,
  })
}
