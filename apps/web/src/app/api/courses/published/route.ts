import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const courses = await prisma.course.findMany({
      where: {
        status: { in: ['PUBLISHED', 'DRAFT'] },
      },
      select: {
        id: true,
        code: true,
        title: true,
        status: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ courses })
  } catch {
    return NextResponse.json({ courses: [] })
  }
}
