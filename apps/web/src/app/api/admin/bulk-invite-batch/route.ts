import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { requireRole } from '@/modules/auth/authorization'
import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { bulkTrainingInviteTemplate } from '@/lib/email-templates'
import { createNotification } from '@/modules/notifications/repository'
import { logAuditAction } from '@/modules/audit/actions'
import { getUserPasswordCredential } from '@/modules/auth/password'

export async function POST(req: NextRequest) {
  const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])

  try {
    const body = await req.json()
    const { emails, courseId, dueAt: dueAtStr, inviteCode: requestedCode } = body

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
          isMandatory: true,
        },
        select: { id: true, code: true, title: true, status: true, createdById: true, defaultDeadlineDays: true },
      })
    }

    // Auto-publish any draft courses being assigned
    for (const course of coursesToAssign) {
      if (course.status === 'DRAFT') {
        await prisma.course.update({
          where: { id: course.id },
          data: { status: 'PUBLISHED', publishedAt: new Date() },
        }).catch(() => null)
      }
    }

    const primaryCourse = coursesToAssign[0]

    // Generate a guaranteed unique, random cryptographic invite code for this batch (e.g. QMS-7FA3B9)
    let batchInviteCode = requestedCode ? String(requestedCode).trim().toUpperCase() : ''

    if (!batchInviteCode) {
      let isUnique = false
      let attempts = 0
      while (!isUnique && attempts < 15) {
        attempts++
        const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase()
        batchInviteCode = `QMS-${randomHex}`
        const existing = await prisma.inviteCode.findUnique({ where: { code: batchInviteCode } })
        if (!existing) isUnique = true
      }
      if (!isUnique || !batchInviteCode) {
        batchInviteCode = `QMS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
      }
    }

    // Ensure invite code is created in database
    const codeRecord = await prisma.inviteCode.findUnique({ where: { code: batchInviteCode } })
    if (!codeRecord) {
      await prisma.inviteCode.create({
        data: {
          code: batchInviteCode,
          createdBy: adminUser.id,
          maxUses: Math.max(1000, emails.length * 2),
          currentUses: 0,
          isActive: true,
          metadata: {
            department: 'Regulatory Operations',
            role: 'LEARNER',
            courseId: primaryCourse?.id || null,
            courseCode: primaryCourse?.code || null,
            courseTitle: primaryCourse?.title || null,
            batchGenerated: true,
            createdAt: new Date().toISOString(),
          },
        },
      }).catch(() => null)
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'
    const results = {
      total: emails.length,
      created: 0,
      existing: 0,
      assigned: 0,
      emailsSent: 0,
      errors: [] as string[],
    }

    const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

    const sanitizedRecipients: { email: string; name?: string; department?: string }[] = []
    const invalidItems: string[] = []

    for (const item of emails) {
      let rawEmail = typeof item === 'string' ? item : item?.email || ''
      rawEmail = rawEmail.replace(/["';,]/g, '').trim().toLowerCase()

      if (EMAIL_REGEX.test(rawEmail)) {
        sanitizedRecipients.push({
          email: rawEmail,
          name: typeof item === 'object' && item?.name ? String(item.name).trim() : undefined,
          department: typeof item === 'object' && item?.department ? String(item.department).trim() : undefined,
        })
      } else {
        invalidItems.push(typeof item === 'string' ? item : JSON.stringify(item))
      }
    }

    if (invalidItems.length > 0) {
      results.errors.push(`Skipped ${invalidItems.length} invalid email format(s)`)
    }

    // Process all recipients concurrently for fast execution
    await Promise.all(
      sanitizedRecipients.map(async (recipient) => {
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
                inviteCodeUsed: batchInviteCode,
              },
            })
            results.created++
          } else {
            results.existing++
            await prisma.user.update({
              where: { id: user.id },
              data: {
                inviteCodeUsed: user.inviteCodeUsed || batchInviteCode,
                ...(recipient.name && (!user.name || user.name.includes('@')) ? { name: recipient.name } : {}),
                ...(recipient.department ? { department: recipient.department } : {}),
              },
            }).catch(() => null)
          }

          // Assign courses
          for (const course of coursesToAssign) {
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

          const courseTitle = coursesToAssign.map((c) => c.title).join(', ') || 'NAFDAC QMS Training'

          // Check if an invite email was already sent/queued to this officer recently
          const alreadyEmailed = await prisma.emailNotification.findFirst({
            where: {
              recipientEmail: email,
              subject: { contains: 'Training Enrollment' },
              queuedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
            },
            select: { id: true },
          }).catch(() => null)

          if (!alreadyEmailed) {
            // Activated staff receive course details only. New or pending
            // accounts receive the invitation code needed for sign-up.
            const isActivated = Boolean(await getUserPasswordCredential(email))
            const portalUrl = isActivated ? `${appUrl}/` : `${appUrl}/login?tab=signup`
            const emailBody = bulkTrainingInviteTemplate(
              user.name,
              courseTitle,
              portalUrl,
              isActivated ? undefined : batchInviteCode,
            )

            await queueEmailNotification({
              recipientEmail: email,
              subject: `NAFDAC Training Enrollment: ${courseTitle}`,
              body: emailBody,
              userId: user.id,
              skipImmediateSend: true,
              metadata: { bulkInvite: true, courseIds: coursesToAssign.map((c) => c.id), inviteCode: batchInviteCode },
            }).catch(() => null)
            results.emailsSent++
          }

          // In-app notification
          createNotification({
            userId: user.id,
            title: 'Training Course Assigned',
            body: `You have been enrolled in: ${courseTitle}`,
            href: coursesToAssign.length === 1 ? `/courses/${coursesToAssign[0].code}` : '/dashboard',
            tone: 'INFO',
            metadata: { bulkInvite: true, inviteCode: batchInviteCode },
          }).catch(() => null)
        } catch (itemErr) {
          console.error(`Batch recipient processing error for ${email}:`, itemErr)
          results.errors.push(`${email}: Failed to process enrollment`)
        }
      })
    )

    await logAuditAction({
      action: 'STAFF_BATCH_INVITED',
      entityType: 'USER',
      entityId: batchInviteCode,
      actorUserId: adminUser.id,
      metadata: {
        totalEmails: emails.length,
        created: results.created,
        assigned: results.assigned,
        batchInviteCode,
        courseId: primaryCourse?.id,
      },
    })

    return NextResponse.json({
      success: true,
      results,
      batchInviteCode,
      courseTitle: primaryCourse?.title || coursesToAssign.map((c) => c.title).join(', ') || 'Mandatory QMS Training',
      courseCode: primaryCourse?.code || 'QMS',
    })
  } catch (err) {
    console.error('bulk-invite-batch error:', err)
    return NextResponse.json({ error: 'Batch processing failed' }, { status: 500 })
  }
}
