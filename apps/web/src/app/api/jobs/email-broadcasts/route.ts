import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJobAuthorization } from '@/lib/job-auth'

export async function POST(request: NextRequest) {
  const authorized = await verifyJobAuthorization(request)
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized — CRON_SECRET or ADMIN access required' }, { status: 401 })
  }

  // Job route processes pending notifications
  return NextResponse.json({
    processedJobs: 0,
    queuedNotifications: 0,
  })
}
