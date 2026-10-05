import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    // Only return PUBLISHED and PUBLIC courses with minimal fields to prevent data exposure
    const courses = await prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
      },
      select: {
        id: true,
        code: true,
        title: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(
      { courses },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    )
  } catch (error) {
    console.error('Error fetching published courses:', error)
    return NextResponse.json(
      { courses: [] },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, private',
        },
      }
    )
  }
}
