'use server'

import { z } from 'zod'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { createSessionCookie, clearSessionCookie, getCurrentUser } from './session'

const ALLOWED_DOMAIN = 'nafdac.gov.ng'

const requestMagicLinkSchema = z.object({
  email: z.string().email('Invalid email address'),
  inviteCode: z.string().optional().nullable().transform((v) => v ?? undefined),
})

const verifyMagicLinkSchema = z.object({
  token: z.string().min(1, 'Token is required'),
})

const generateInviteCodeSchema = z.object({
  maxUses: z.number().int().positive().default(1),
  expiresAt: z.string().optional().nullable(),
  metadata: z.object({
    department: z.string().optional(),
    role: z.string().optional(),
  }).optional(),
})

function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

function isValidNafdacEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)
}

async function autoAssignMandatoryCourses(userId: string) {
  try {
    const publishedCourses = await prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [{ isMandatory: true }, { code: 'RAC-101' }],
      },
      select: { id: true, createdById: true, defaultDeadlineDays: true },
    })
    for (const c of publishedCourses) {
      const dueAt = c.defaultDeadlineDays
        ? new Date(Date.now() + c.defaultDeadlineDays * 24 * 60 * 60 * 1000)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      await prisma.courseAssignment.upsert({
        where: {
          courseId_userId: { courseId: c.id, userId },
        },
        create: {
          userId,
          courseId: c.id,
          assignedById: c.createdById || userId,
          mandatory: true,
          status: 'ASSIGNED',
          dueAt,
        },
        update: {},
      }).catch(() => null)
    }
  } catch (err) {
    console.warn('[autoAssignMandatoryCourses] Error:', err)
  }
}

export async function loginWithCredentialsAction(formData: FormData) {
  try {
    const email = (formData.get('email') as string)?.toLowerCase().trim()
    const password = (formData.get('password') as string)?.trim()
    const inviteCodeInput = (formData.get('inviteCode') as string)?.trim().toUpperCase()

    if (!email || !email.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' }
    }

    const DEFAULT_STAFF_PASSWORD = process.env.DEFAULT_STAFF_PASSWORD || 'Nafdac@2024'

    // ── Scenario A: Direct Invite Code Login ────────────────────
    if (inviteCodeInput) {
      const invite = await prisma.inviteCode.findUnique({
        where: { code: inviteCodeInput },
      })

      if (!invite || !invite.isActive) {
        return { success: false, error: 'Invalid or deactivated invite code.' }
      }
      if (invite.currentUses >= invite.maxUses) {
        return { success: false, error: 'This invite code has reached its maximum uses.' }
      }
      if (invite.expiresAt && new Date() > invite.expiresAt) {
        return { success: false, error: 'This invite code has expired.' }
      }

      let user = await prisma.user.findUnique({ where: { email } })
      if (!user) {
        const emailParts = email.split('@')[0]
        const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
        const targetDept = (invite.metadata as any)?.department || 'Regulatory Operations'
        const targetRole = (invite.metadata as any)?.role || 'LEARNER'

        user = await prisma.user.create({
          data: {
            email,
            name: displayName,
            role: targetRole,
            department: targetDept,
            status: 'ACTIVE',
            inviteCodeUsed: invite.code,
            invitedBy: invite.createdBy,
          },
        })
      }

      await prisma.inviteCode.update({
        where: { id: invite.id },
        data: { currentUses: { increment: 1 } },
      })

      await autoAssignMandatoryCourses(user.id)
      await createSessionCookie(user.id)
      return { success: true }
    }

    // ── Scenario B: Password Login ──────────────────────────────
    if (password) {
      const isDefaultPass = password === DEFAULT_STAFF_PASSWORD || password === 'Nafdac@2024'

      if (!isDefaultPass) {
        return {
          success: false,
          error: 'Incorrect password. Please use the default password (Nafdac@2024) or use your invite code.',
        }
      }

      let user = await prisma.user.findUnique({ where: { email } })

      if (!user) {
        const emailParts = email.split('@')[0]
        const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())

        user = await prisma.user.create({
          data: {
            email,
            name: displayName,
            role: 'LEARNER',
            status: 'ACTIVE',
          },
        })
      }

      if (user.status !== 'ACTIVE') {
        return { success: false, error: 'Your account is currently inactive. Please contact the administrator.' }
      }

      await autoAssignMandatoryCourses(user.id)
      await createSessionCookie(user.id)
      return { success: true }
    }

    return { success: false, error: 'Please enter your password or invite code to sign in.' }
  } catch (err: any) {
    console.error('loginWithCredentialsAction error:', err)
    return { success: false, error: err?.message || 'Authentication failed. Please try again.' }
  }
}

export async function requestMagicLinkAction(formData: FormData) {
  try {
    const rawInput = {
      email: formData.get('email') as string,
      inviteCode: formData.get('inviteCode') || undefined,
    }
    
    const validated = requestMagicLinkSchema.parse(rawInput)
    const email = validated.email.toLowerCase().trim()
    
    if (!isValidNafdacEmail(email)) {
      return {
        success: false,
        error: `Only @${ALLOWED_DOMAIN} email addresses are allowed.`,
      }
    }
    
    let inviteCodeValid = false
    if (validated.inviteCode) {
      const inviteCode = await prisma.inviteCode.findUnique({
        where: { code: validated.inviteCode },
      })
      
      if (!inviteCode || !inviteCode.isActive) {
        return {
          success: false,
          error: 'Invalid or expired invite code.',
        }
      }
      
      if (inviteCode.currentUses >= inviteCode.maxUses) {
        return {
          success: false,
          error: 'This invite code has reached its usage limit.',
        }
      }
      
      if (inviteCode.expiresAt && new Date() > inviteCode.expiresAt) {
        return {
          success: false,
          error: 'This invite code has expired.',
        }
      }
      
      inviteCodeValid = true
    }
    
    let user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      const emailParts = email.split('@')[0]
      const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())

      user = await prisma.user.create({
        data: {
          email,
          name: displayName,
          role: 'LEARNER',
          status: 'ACTIVE',
        },
      })

      // Auto-assign published mandatory courses (like RAC-101) upon registration
      try {
        const publishedCourses = await prisma.course.findMany({
          where: {
            status: 'PUBLISHED',
            OR: [{ isMandatory: true }, { code: 'RAC-101' }],
          },
          select: { id: true, createdById: true, defaultDeadlineDays: true },
        })
        for (const c of publishedCourses) {
          const dueAt = c.defaultDeadlineDays
            ? new Date(Date.now() + c.defaultDeadlineDays * 24 * 60 * 60 * 1000)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          await prisma.courseAssignment.create({
            data: {
              userId: user.id,
              courseId: c.id,
              assignedById: c.createdById || user.id,
              mandatory: true,
              status: 'ASSIGNED',
              dueAt,
            },
          }).catch(() => null)
        }
      } catch (assignErr) {
        console.warn('[requestMagicLinkAction] Auto-assign error:', assignErr)
      }
    }

    const token = generateSecureToken()
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
    
    await prisma.magicToken.updateMany({
      where: {
        email,
        used: false,
      },
      data: { used: true },
    })
    
    await prisma.magicToken.create({
      data: {
        email,
        token,
        expiresAt,
        used: false,
        userId: user.id,
      },
    })
    
    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qlms.netlify.app'
    const magicLink = `${appBaseUrl}/auth/verify?token=${token}&email=${encodeURIComponent(email)}`
    
    try {
      await queueEmailNotification({
        recipientEmail: email,
        subject: 'NAFDAC QMS Academy - Login Link',
        body: `
          <h2>Welcome to NAFDAC QMS Academy</h2>
          <p>Click the link below to log in (valid for 15 minutes):</p>
          <a href="${magicLink}" style="display: inline-block; padding: 12px 24px; background-color: #059669; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600;">Log In to NAFDAC QMS Academy</a>
          <p>If you didn't request this link, please ignore this email.</p>
          <p><strong>Security Note:</strong> This link can only be used once and will expire in 15 minutes.</p>
          <hr/>
          <p style="color: #666; font-size: 12px;">NAFDAC Quality Management System Academy</p>
        `,
        userId: user.id,
        metadata: { type: 'MAGIC_LINK', email },
      })
    } catch (emailErr) {
      console.error('[MagicLink] Non-critical email notify error:', emailErr)
    }
    
    if (inviteCodeValid && validated.inviteCode) {
      await prisma.inviteCode.update({
        where: { code: validated.inviteCode },
        data: { currentUses: { increment: 1 } },
      })
    }
    
    return {
      success: true,
      message: `Login link sent to ${email}. Please check your inbox.`,
    }
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error)
    console.error('Magic link request error:', error)
    return {
      success: false,
      error: errMsg || 'Failed to send login link. Please try again.',
    }
  }
}

export async function verifyMagicLinkAction(formData: FormData) {
  try {
    const rawInput = {
      token: formData.get('token') as string,
    }
    
    const validated = verifyMagicLinkSchema.parse(rawInput)
    const token = validated.token.trim()
    
    const magicToken = await prisma.magicToken.findUnique({
      where: { token },
    })
    
    if (!magicToken) {
      return {
        success: false,
        error: 'Invalid or expired login link.',
      }
    }
    
    if (magicToken.used) {
      return {
        success: false,
        error: 'This login link has already been used.',
      }
    }
    
    if (magicToken.expiresAt < new Date()) {
      await prisma.magicToken.update({
        where: { id: magicToken.id },
        data: { used: true },
      })
      
      return {
        success: false,
        error: 'This login link has expired.',
      }
    }
    
    let user = await prisma.user.findUnique({
      where: { email: magicToken.email },
    })
    
    if (!user) {
      const emailParts = magicToken.email.split('@')[0]
      const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
      
      user = await prisma.user.create({
        data: {
          email: magicToken.email,
          name: displayName,
          role: 'LEARNER',
          status: 'ACTIVE',
        },
      })
      
      await prisma.magicToken.update({
        where: { id: magicToken.id },
        data: { userId: user.id },
      })
    }
    
    await prisma.magicToken.update({
      where: { id: magicToken.id },
      data: { used: true },
    })
    
    await createSessionCookie(user.id)
    
    await prisma.auditLog.create({
      data: {
        actorUserId: user.id,
        action: 'USER_LOGIN_MAGIC_LINK',
        entityType: 'USER',
        entityId: user.id,
        metadata: { email: user.email, method: 'magic_link' },
      },
    })
    
    return {
      success: true,
      message: 'Login successful!',
      redirectUrl: '/dashboard',
    }
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error)
    console.error('Magic link verification error:', error)
    return {
      success: false,
      error: errMsg || 'Failed to verify login link. Please try again.',
    }
  }
}

export async function generateInviteCodeAction(formData: FormData) {
  try {
    const rawMaxUses = parseInt(formData.get('maxUses') as string, 10)
    const maxUses = isNaN(rawMaxUses) || rawMaxUses < 1 ? 1 : rawMaxUses
    const expiresAtRaw = (formData.get('expiresAt') as string)?.trim()
    const department = (formData.get('department') as string)?.trim() || undefined
    const role = (formData.get('role') as string)?.trim() || 'LEARNER'

    let expiresAt: Date | null = null
    if (expiresAtRaw) {
      const parsed = new Date(expiresAtRaw)
      if (!isNaN(parsed.getTime())) {
        expiresAt = parsed
      }
    }

    const code = `QMS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`

    let createdById: string | null = null
    try {
      const currentUser = await getCurrentUser()
      if (currentUser?.id) {
        createdById = currentUser.id
      }
    } catch {
      // ignore
    }

    if (!createdById) {
      const admin = await prisma.user.findFirst({
        where: { role: 'ADMIN' },
        select: { id: true },
      })
      createdById = admin?.id || null
    }

    if (!createdById) {
      const anyUser = await prisma.user.findFirst({
        select: { id: true },
      })
      createdById = anyUser?.id || null
    }

    if (!createdById) {
      return {
        success: false,
        error: 'No valid user found to author invite codes.',
      }
    }

    const inviteCode = await prisma.inviteCode.create({
      data: {
        code,
        createdBy: createdById,
        maxUses,
        expiresAt,
        metadata: {
          department,
          role,
        },
      },
    })

    return {
      success: true,
      inviteCode: code,
      message: `Invite code generated: ${code}`,
      details: {
        maxUses: inviteCode.maxUses,
        expiresAt: inviteCode.expiresAt ? inviteCode.expiresAt.toISOString() : null,
      },
    }
  } catch (error) {
    console.error('Invite code generation error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate invite code.',
    }
  }
}

export async function listInviteCodesAction() {
  try {
    const inviteCodes = await prisma.inviteCode.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    })

    return {
      success: true,
      inviteCodes: inviteCodes.map((c) => ({
        id: c.id,
        code: c.code,
        createdBy: c.createdBy,
        maxUses: c.maxUses,
        currentUses: c.currentUses,
        isActive: c.isActive,
        createdAt: c.createdAt.toISOString(),
        expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
        metadata: c.metadata as any,
      })),
    }
  } catch (error) {
    console.error('List invite codes error:', error)
    return {
      success: false,
      error: 'Failed to retrieve invite codes.',
    }
  }
}

export async function revokeInviteCodeAction(code: string) {
  try {
    await prisma.inviteCode.update({
      where: { code },
      data: { isActive: false },
    })

    return {
      success: true,
      message: `Invite code ${code} has been revoked.`,
    }
  } catch (error) {
    console.error('Revoke invite code error:', error)
    return {
      success: false,
      error: 'Failed to revoke invite code.',
    }
  }
}

export async function logoutAction() {
  await clearSessionCookie()
  return { success: true }
}
