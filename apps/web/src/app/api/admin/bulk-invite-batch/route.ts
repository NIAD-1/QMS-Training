import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/modules/auth/session'
import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { bulkTrainingInviteTemplate } from '@/lib/email-templates'
import { createNotification } from '@/modules/notifications/repository'

export async function POST(req: NextRequest) {
  const adminUser = await getCurrentUser()
  if (!adminUser || (adminUser.role !== 'ADMIN' && adminUser.role !== 'SUPERVISOR')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { emails, courseId, dueAt: dueAtStr } = body

    if (!Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json({ error: 'No emails provided' }, { status: 400 })
    }

    const dueAt = dueAtStr ? new Date(dueAtStr) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    // Find courses to assign
    let coursesToAssign: { id: string; code: string; title: string; status?: string; createdById: string; defaultDeadlineDays: number | null }[] = []

    if (courseId) {
      const course = await prisma.course.findUnique({
        where: { id: courseId },
        select: { id: true, code: true, title: true, status: true, createdById: true, defaultDeadlineDays: true },
      })
      if (course) coursesToAssign = [course]
    } else {
      coursesToAssign = await prisma.course.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ isMandatory: true }, { code: 'RAC-101' }],
        },
        select: { id: true, code: true, title: true, status: true, createdById: true, defaultDeadlineDays: true },
      })
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qlms.netlify.app'
    const results = {
      total: emails.length,
      created: 0,
      existing: 0,
      assigned: 0,
      emailsSent: 0,
      errors: [] as string[],
    }

    const sanitizedRecipients: { email: string; name?: string; department?: string }[] = emails
      .map((item: any) => {
        if (typeof item === 'string') {
          return { email: item.trim().toLowerCase() }
        }
        return {
          email: item?.email ? String(item.email).trim().toLowerCase() : '',
          name: item?.name ? String(item.name).trim() : undefined,
          department: item?.department ? String(item.department).trim() : undefined,
        }
      })
      .filter((r) => r.email && r.email.includes('@'))

    for (const recipient of sanitizedRecipients) {
      const email = recipient.email
      try {
        let user = await prisma.user.findUnique({ where: { email } })

        if (!user) {
          const emailParts = email.split('@')[0]
          const fallbackName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())

          user = await prisma.user.create({
            data: {
              email,
              name: recipient.name || fallbackName,
              department: recipient.department || 'Regulatory Operations',
              role: 'LEARNER',
              status: 'ACTIVE',
              invitedBy: adminUser.id,
            },
          })
          results.created++
        } else {
          results.existing++
          if (recipient.name && (!user.name || user.name.includes('@'))) {
            await prisma.user.update({
              where: { id: user.id },
              data: {
                name: recipient.name,
                ...(recipient.department ? { department: recipient.department } : {}),
              },
            }).catch(() => null)
          }
        }

        // Assign courses
        for (const course of coursesToAssign) {
          if (course.status === 'DRAFT') {
            await prisma.course.update({
              where: { id: course.id },
              data: { status: 'PUBLISHED', publishedAt: new Date() },
            }).catch(() => null)
          }

          const courseDueAt = course.defaultDeadlineDays
            ? new Date(Date.now() + course.defaultDeadlineDays * 24 * 60 * 60 * 1000)
            : dueAt

          await prisma.courseAssignment.upsert({
            where: {
              courseId_userId: { courseId: course.id, userId: user.id },
            },
            create: {
              courseId: course.id,
              userId: user.id,
              assignedById: adminUser.id,
              mandatory: true,
              status: 'ASSIGNED',
              dueAt: courseDueAt,
            },
            update: {},
          })
          results.assigned++
        }

        // Send email
        const courseTitle = coursesToAssign.map((c) => c.title).join(', ') || 'NAFDAC QMS Training'
        const loginUrl = `${appUrl}/login`
        const emailBody = bulkTrainingInviteTemplate(user.name, courseTitle, loginUrl)

        await queueEmailNotification({
          recipientEmail: email,
          subject: `NAFDAC Training Enrollment: ${courseTitle}`,
          body: emailBody,
          userId: user.id,
          metadata: { bulkInvite: true, courseIds: coursesToAssign.map((c) => c.id) },
        }).catch(() => null)
        results.emailsSent++

        // In-app notification
        createNotification({
          userId: user.id,
          title: 'Training Course Assigned',
          body: `You have been enrolled in: ${courseTitle}`,
          href: coursesToAssign.length === 1 ? `/courses/${coursesToAssign[0].code}` : '/dashboard',
          tone: 'INFO',
          metadata: { bulkInvite: true },
        }).catch(() => null)

      } catch (itemErr: any) {
        results.errors.push(`${email}: ${itemErr?.message || 'Processing error'}`)
      }
    }

    return NextResponse.json({ success: true, results })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Batch processing failed' }, { status: 500 })
  }
}
