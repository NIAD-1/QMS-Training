import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/modules/auth/session'
import { prisma } from '@/lib/prisma'
import { formatDirectorateName } from '@/lib/constants/directorates'

export async function GET(req: NextRequest) {
  const currentUser = await getCurrentUser()
  if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPERVISOR' && currentUser.role !== 'AUDITOR')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const [assignments, attempts, certificates, lessonProgresses] = await Promise.all([
      prisma.courseAssignment.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true,
              role: true,
              status: true,
            },
          },
          course: {
            select: {
              id: true,
              code: true,
              title: true,
            },
          },
        },
        orderBy: [{ user: { department: 'asc' } }, { user: { name: 'asc' } }],
      }),
      prisma.assessmentAttempt.findMany({
        select: {
          id: true,
          userId: true,
          courseId: true,
          score: true,
          passed: true,
          submittedAt: true,
          assessment: {
            select: {
              stage: true,
              title: true,
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
      }),
      prisma.certificate.findMany({
        select: {
          userId: true,
          courseId: true,
          certificateNumber: true,
          verificationToken: true,
          issuedAt: true,
        },
      }),
      prisma.lessonProgress.findMany({
        select: {
          userId: true,
          lesson: { select: { moduleId: true, module: { select: { courseId: true } } } },
          watchSeconds: true,
        },
      }),
    ])

    // Index assessment attempts by userId_courseId
    type AttemptSummary = {
      preTestScore: number | null
      preTestDate: string | null
      postTestScore: number | null
      postTestDate: string | null
      passed: boolean
      attemptsCount: number
    }

    const attemptsMap = new Map<string, AttemptSummary>()
    for (const att of attempts) {
      const key = `${att.userId}_${att.courseId}`
      if (!attemptsMap.has(key)) {
        attemptsMap.set(key, {
          preTestScore: null,
          preTestDate: null,
          postTestScore: null,
          postTestDate: null,
          passed: false,
          attemptsCount: 0,
        })
      }
      const item = attemptsMap.get(key)!
      item.attemptsCount++

      if (att.assessment?.stage === 'PRE_TEST') {
        if (item.preTestScore === null || att.score > item.preTestScore) {
          item.preTestScore = att.score
          item.preTestDate = att.submittedAt.toISOString().split('T')[0]
        }
      } else {
        if (item.postTestScore === null || att.score > item.postTestScore) {
          item.postTestScore = att.score
          item.postTestDate = att.submittedAt.toISOString().split('T')[0]
        }
        if (att.passed) {
          item.passed = true
        }
      }
    }

    // Index certificates by userId_courseId
    const certMap = new Map<string, { certNo: string; token: string; issuedAt: string }>()
    for (const cert of certificates) {
      certMap.set(`${cert.userId}_${cert.courseId}`, {
        certNo: cert.certificateNumber,
        token: cert.verificationToken,
        issuedAt: cert.issuedAt.toISOString().split('T')[0],
      })
    }

    // Index total watch time by userId_courseId
    const watchMap = new Map<string, number>()
    for (const lp of lessonProgresses) {
      const courseId = lp.lesson?.module?.courseId
      if (courseId && lp.watchSeconds) {
        const key = `${lp.userId}_${courseId}`
        watchMap.set(key, (watchMap.get(key) || 0) + lp.watchSeconds)
      }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://nafdac-qms-academy.vercel.app'

    // CSV Headers
    const headers = [
      'Officer Name',
      'Email Address',
      'Directorate / Department',
      'User Role',
      'Account Status',
      'Course Code',
      'Course Title',
      'Course Status',
      'Assigned Date',
      'Completion Date',
      'Pre-Test Score (%)',
      'Pre-Test Date',
      'Post-Test Score (%)',
      'Post-Test Date',
      'Test Attempts Count',
      'Mastery Exam Passed',
      'Certificate Number',
      'Certificate Verification URL',
      'Study Time (Minutes)',
    ]

    function escapeCSV(val: string | number | null | undefined): string {
      if (val === null || val === undefined) return '""'
      const str = String(val).replace(/"/g, '""')
      return `"${str}"`
    }

    const rows = assignments.map((a) => {
      const key = `${a.userId}_${a.courseId}`
      const att = attemptsMap.get(key)
      const cert = certMap.get(key)
      const totalWatchSecs = watchMap.get(key) || 0
      const watchMinutes = Math.round(totalWatchSecs / 60)

      const fallbackName = a.user?.name && !a.user.name.includes('@')
        ? a.user.name
        : a.user?.email
        ? a.user.email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
        : 'Staff Officer'

      const certVerificationUrl = cert ? `${appUrl}/verify/${cert.token}` : ''

      return [
        escapeCSV(fallbackName),
        escapeCSV(a.user?.email || ''),
        escapeCSV(formatDirectorateName(a.user?.department || 'Unassigned')),
        escapeCSV(a.user?.role || 'LEARNER'),
        escapeCSV(a.user?.status || 'ACTIVE'),
        escapeCSV(a.course?.code || ''),
        escapeCSV(a.course?.title || ''),
        escapeCSV(a.status),
        escapeCSV(a.assignedAt ? a.assignedAt.toISOString().split('T')[0] : ''),
        escapeCSV(a.completedAt ? a.completedAt.toISOString().split('T')[0] : 'Pending'),
        escapeCSV(att?.preTestScore !== null && att?.preTestScore !== undefined ? `${att.preTestScore}%` : 'N/A'),
        escapeCSV(att?.preTestDate || 'N/A'),
        escapeCSV(att?.postTestScore !== null && att?.postTestScore !== undefined ? `${att.postTestScore}%` : 'N/A'),
        escapeCSV(att?.postTestDate || 'N/A'),
        escapeCSV(att?.attemptsCount || 0),
        escapeCSV(att?.passed || a.status === 'COMPLETED' ? 'YES' : 'NO'),
        escapeCSV(cert?.certNo || 'None'),
        escapeCSV(certVerificationUrl),
        escapeCSV(watchMinutes),
      ].join(',')
    })

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
    const today = new Date().toISOString().split('T')[0]

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="nafdac-qms-training-records-${today}.csv"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to generate training records CSV' }, { status: 500 })
  }
}
