import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const [userCount, courseCount, certCount, assignmentCount] = await Promise.all([
      prisma.user.count(),
      prisma.course.count(),
      prisma.certificate.count(),
      prisma.courseAssignment.count(),
    ])

    return NextResponse.json({
      status: 'healthy',
      database: 'connected',
      recordsIntact: true,
      stats: {
        totalUsers: userCount,
        totalCourses: courseCount,
        certificatesIssued: certCount,
        activeAssignments: assignmentCount,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    return NextResponse.json({
      status: 'error',
      database: 'disconnected',
      recordsIntact: 'unknown',
      error: error?.message || 'Database connection error',
      suggestion: 'Ensure DATABASE_URL and DIRECT_URL are configured in Vercel Environment Variables.',
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}
