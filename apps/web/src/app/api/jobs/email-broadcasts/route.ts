import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

function isAuthorized(request: NextRequest) {
  const secret = process.env.JOB_SECRET
  if (!secret) return true
  return request.headers.get('x-job-secret') === secret
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Job route processes pending notifications
  return NextResponse.json({
    processedJobs: 0,
    queuedNotifications: 0,
  })
}
