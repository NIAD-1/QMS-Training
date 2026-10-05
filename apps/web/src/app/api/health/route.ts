import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/modules/auth/session'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    // Verify database connectivity safely with a lightweight query
    await prisma.$queryRaw`SELECT 1`

    const user = await getCurrentUser()

    // Only expose internal system statistics and database metrics to authenticated administrators
    if (user && (user.role === 'ADMIN' || user.role === 'SUPERVISOR')) {
      const [userCount, courseCount, certCount, assignmentCount] = await Promise.all([
        prisma.user.count(),
        prisma.course.count(),
        prisma.certificate.count(),
        prisma.courseAssignment.count(),
      ])

      return NextResponse.json(
        {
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
        },
        {
          headers: {
            'Cache-Control': 'no-store, private',
          },
        }
      )
    }

    // Public response: minimal status indicator without leaking internal stats or metadata
    return NextResponse.json(
      {
        status: 'healthy',
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    )
  } catch (error) {
    console.error('Healthcheck database ping failed:', error)

    // Secure response: do not leak raw exception messages, connection strings, or system paths
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    )
  }
}
