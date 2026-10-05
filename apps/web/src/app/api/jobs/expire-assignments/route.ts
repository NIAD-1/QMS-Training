import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJobAuthorization } from '@/lib/job-auth'

export async function POST(request: NextRequest) {
  const authorized = await verifyJobAuthorization(request)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized — CRON_SECRET or ADMIN access required' }, { status: 401 })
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
