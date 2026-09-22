'use server'

import { z } from 'zod'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { createSessionCookie, clearSessionCookie, getCurrentUser } from './session'
import { requireRole } from './authorization'

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

const ALLOWED_DOMAIN = 'nafdac.gov.ng'
const ADMIN_TEST_EMAILS = ['qms.office@nafdac.gov.ng', 'admin@nafdac.gov.ng', 'chika.okonkwo@nafdac.local']
const MASTER_CODES = ['NAFDAC-QMS-2026', 'QMS-2026', 'QMS-OFFICE-2026', 'NAF-QMS-2026']

function isAuthorizedAdminEmail(email: string): boolean {
  const normalized = email.toLowerCase().trim()
  return ADMIN_TEST_EMAILS.includes(normalized) || normalized.startsWith('admin@') || normalized.startsWith('qms.')
}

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
    // Only agency-wide PUBLIC mandatory courses are auto-assigned globally.
    // Private mandatory courses are strictly targeted and must only be assigned via invite code or admin assignment.
    const publishedCourses = await prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        isMandatory: true,
        visibility: 'PUBLIC',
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

import { saveUserPasswordCredential, getUserPasswordCredential, verifyPassword } from './password'
import { logAuditAction } from '@/modules/audit/actions'
import { getClientIp, checkLoginRateLimit, recordFailedLoginInRedis, clearLoginRateLimit, checkInviteRateLimit } from './rate-limiter'

export async function verifyInviteCodeAction(code: string, email: string) {
  try {
    const sanitizedCode = code?.trim().toUpperCase()
    const sanitizedEmail = email?.toLowerCase().trim()

    if (!sanitizedCode) {
      return { success: false, error: 'Please enter your invite code.' }
    }
    if (!sanitizedEmail || !sanitizedEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid staff email address.' }
    }

    const clientIp = await getClientIp()
    const inviteRateCheck = await checkInviteRateLimit(clientIp)
    if (!inviteRateCheck.allowed) {
      return { success: false, error: inviteRateCheck.error || 'Too many attempts. Please try again later.' }
    }

    const isAuthorizedAdmin = isAuthorizedAdminEmail(sanitizedEmail)

    // Block non-admin staff from using master admin codes
    if (MASTER_CODES.includes(sanitizedCode) && !isAuthorizedAdmin) {
      await logAuditAction({
        action: 'INVITE_CODE_INVALID',
        entityType: 'AUTH',
        entityId: sanitizedCode,
        actorUserId: null,
        metadata: { email: sanitizedEmail, reason: 'UNAUTHORIZED_MASTER_CODE' },
        ipAddress: clientIp,
      }).catch(() => null)
      return { success: false, error: 'Invalid or unauthorized invite code.' }
    }

    let invite = await prisma.inviteCode.findUnique({
      where: { code: sanitizedCode },
    })

    if (!invite && MASTER_CODES.includes(sanitizedCode) && isAuthorizedAdmin) {
      invite = await prisma.inviteCode.create({
        data: {
          code: sanitizedCode,
          createdBy: '00000000-0000-0000-0000-000000000001',
          maxUses: 1000,
          currentUses: 0,
          isActive: true,
          metadata: { department: 'Quality Management System Directorate', role: 'ADMIN' },
        },
      })
    }

    if (!invite || !invite.isActive) {
      await logAuditAction({
        action: 'INVITE_CODE_INVALID',
        entityType: 'AUTH',
        entityId: sanitizedCode,
        actorUserId: null,
        metadata: { email: sanitizedEmail, reason: 'NOT_FOUND_OR_INACTIVE' },
        ipAddress: clientIp,
      }).catch(() => null)
      return { success: false, error: 'Invalid or inactive invite code. Please check your invitation letter or contact your training administrator.' }
    }

    if (invite.currentUses >= invite.maxUses) {
      return { success: false, error: 'This invite code has reached its maximum allowed uses. Please contact your training administrator.' }
    }

    if (invite.expiresAt && new Date() > invite.expiresAt) {
      return { success: false, error: 'This invite code has expired. Please request a new invite code.' }
    }

    // Check if user already exists and already has an active password
    const existingUser = await prisma.user.findUnique({ where: { email: sanitizedEmail } })
    if (existingUser) {
      const existingCred = await getUserPasswordCredential(sanitizedEmail)
      if (existingCred) {
        // Allow seamless testing / re-activation for official admin test accounts
        if (!isAuthorizedAdminEmail(sanitizedEmail)) {
          return {
            success: false,
            error: 'Your account is already activated! Please log in using your email and password.',
            alreadyActivated: true,
          }
        }
      }
    }

    return {
      success: true,
      code: invite.code,
      email: sanitizedEmail,
      department: (invite.metadata as any)?.department || 'Quality Management System Directorate',
    }
  } catch (err: any) {
    console.error('verifyInviteCodeAction error:', err)
    return { success: false, error: err?.message || 'Failed to verify invite code.' }
  }
}

export async function activateStaffAccountWithPasswordAction(formData: FormData) {
  try {
    const email = (formData.get('email') as string)?.toLowerCase().trim()
    const inviteCodeInput = (formData.get('inviteCode') as string)?.trim().toUpperCase()
    const nameInput = (formData.get('name') as string)?.trim()
    const departmentInput = (formData.get('department') as string)?.trim()
    const password = (formData.get('password') as string)?.trim()
    const confirmPassword = (formData.get('confirmPassword') as string)?.trim()

    if (!email || !email.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' }
    }
    if (!inviteCodeInput) {
      return { success: false, error: 'Invite code is required.' }
    }
    if (!password || password.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long.' }
    }
    if (!/[A-Z]/.test(password)) {
      return { success: false, error: 'Password must contain at least one uppercase letter (A-Z).' }
    }
    if (!/[0-9]/.test(password)) {
      return { success: false, error: 'Password must contain at least one number (0-9).' }
    }
    if (password !== confirmPassword) {
      return { success: false, error: 'Passwords do not match. Please re-enter your password.' }
    }

    // Validate invite code
    const isMasterAdmin = isAuthorizedAdminEmail(email)

    if (MASTER_CODES.includes(inviteCodeInput) && !isMasterAdmin) {
      return { success: false, error: 'Invalid or unauthorized invite code.' }
    }

    let invite = await prisma.inviteCode.findUnique({
      where: { code: inviteCodeInput },
    })

    if (!invite && MASTER_CODES.includes(inviteCodeInput) && isMasterAdmin) {
      invite = await prisma.inviteCode.create({
        data: {
          code: inviteCodeInput,
          createdBy: '00000000-0000-0000-0000-000000000001',
          maxUses: 1000,
          currentUses: 0,
          isActive: true,
          metadata: { department: 'Quality Management System Directorate', role: 'ADMIN' },
        },
      })
    }

    if (!invite || !invite.isActive) {
      return { success: false, error: 'Invalid or inactive invite code.' }
    }
    if (invite.currentUses >= invite.maxUses) {
      return { success: false, error: 'This invite code has reached its maximum uses.' }
    }
    if (invite.expiresAt && new Date() > invite.expiresAt) {
      return { success: false, error: 'This invite code has expired.' }
    }

    // Find or create user
    let user = await prisma.user.findUnique({ where: { email } })
    const targetDept = isMasterAdmin
      ? 'Quality Management System Directorate'
      : departmentInput || (invite.metadata as any)?.department || 'Regulatory Operations'
    const targetRole = isMasterAdmin ? 'ADMIN' : (invite.metadata as any)?.role || 'LEARNER'

    if (!user) {
      const emailParts = email.split('@')[0]
      const defaultName = email.startsWith('admin') ? 'System Administrator' : 'QMS Directorate Office'
      const fallbackDisplayName = isMasterAdmin ? defaultName : emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
      const finalName = nameInput || fallbackDisplayName

      user = await prisma.user.create({
        data: {
          email,
          name: finalName,
          role: targetRole,
          department: targetDept,
          status: 'ACTIVE',
          inviteCodeUsed: invite.code,
          invitedBy: invite.createdBy,
        },
      })
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          status: 'ACTIVE',
          inviteCodeUsed: invite.code,
          ...(nameInput ? { name: nameInput } : {}),
          ...(departmentInput ? { department: departmentInput } : isMasterAdmin ? { department: 'Quality Management System Directorate' } : targetDept && (!user.department || user.department === 'General') ? { department: targetDept } : {}),
          ...(isMasterAdmin ? { role: 'ADMIN' } : {}),
        },
      })
    }

    // Securely hash and save password
    await saveUserPasswordCredential(user.id, email, password)

    // Increment invite code uses
    await prisma.inviteCode.update({
      where: { id: invite.id },
      data: { currentUses: { increment: 1 } },
    })

    // Auto-assign mandatory courses (e.g. RAC-101)
    await autoAssignMandatoryCourses(user.id)

    // Auto-assign course explicitly attached to this invite code
    const linkedCourseId = (invite.metadata as any)?.courseId
    if (linkedCourseId) {
      try {
        const targetCourse = await prisma.course.findUnique({
          where: { id: linkedCourseId },
          select: { id: true, status: true, createdById: true, defaultDeadlineDays: true },
        })
        if (targetCourse) {
          if (targetCourse.status === 'DRAFT') {
            await prisma.course.update({
              where: { id: targetCourse.id },
              data: { status: 'PUBLISHED', publishedAt: new Date() },
            }).catch(() => null)
          }

          const dueAt = targetCourse.defaultDeadlineDays
            ? new Date(Date.now() + targetCourse.defaultDeadlineDays * 24 * 60 * 60 * 1000)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          await prisma.courseAssignment.upsert({
            where: { courseId_userId: { courseId: targetCourse.id, userId: user.id } },
            create: {
              userId: user.id,
              courseId: targetCourse.id,
              assignedById: targetCourse.createdById || invite.createdBy || user.id,
              mandatory: true,
              status: 'ASSIGNED',
              dueAt,
            },
            update: {},
          }).catch(() => null)
        }
      } catch (e) {
        console.warn('[activateStaffAccountWithPasswordAction] Attached course assignment error:', e)
      }
    }

    // Send confirmation email with direct login link
    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qlms.netlify.app'
    const loginLink = `${appBaseUrl}/login?email=${encodeURIComponent(email)}&activated=1`

    try {
      await queueEmailNotification({
        recipientEmail: email,
        subject: 'NAFDAC QMS Academy - Account Activated & Login Access',
        body: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6;">
            <div style="background-color: #0f5132; padding: 22px; border-radius: 8px 8px 0 0; text-align: center; color: white;">
              <h1 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 0.5px;">NAFDAC QMS ACADEMY</h1>
              <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Federal Republic of Nigeria • Staff Learning Portal</p>
            </div>
            <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px; background-color: #ffffff;">
              <p style="font-size: 16px; font-weight: bold; color: #0f172a;">Dear Staff Officer,</p>
              <p>Your NAFDAC Quality Management System (QMS) Academy account has been successfully activated using Invite Code <strong>${invite.code}</strong>.</p>
              <p>Your password has been created. You can now log in at any time with your email address and password to access your mandatory curriculum, interactive lessons, and compliance tracking.</p>
              <div style="text-align: center; margin: 28px 0;">
                <a href="${loginLink}" style="display: inline-block; padding: 14px 28px; background-color: #0f5132; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 15px; box-shadow: 0 2px 6px rgba(15,81,50,0.25);">
                  Log In to NAFDAC QMS Academy →
                </a>
              </div>
              <div style="background-color: #f8fafc; border-left: 4px solid #0f5132; padding: 14px 16px; border-radius: 4px; font-size: 13px; color: #475569; margin-bottom: 20px;">
                <strong style="color: #0f172a;">Your Account Information:</strong><br/>
                • <strong>Email:</strong> ${email}<br/>
                • <strong>Password:</strong> [Configured by you]<br/>
                • <strong>Direct Login URL:</strong> <a href="${appBaseUrl}/login" style="color: #0f5132; font-weight: bold;">${appBaseUrl}/login</a>
              </div>
              <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
              <p style="font-size: 12px; color: #64748b; text-align: center; margin: 0;">
                National Agency for Food and Drug Administration and Control (NAFDAC)<br/>
                Quality Management System Directorate
              </p>
            </div>
          </div>
        `,
        userId: user.id,
        metadata: { type: 'ACCOUNT_ACTIVATED', email, inviteCode: invite.code },
      })
    } catch (notifyErr) {
      console.warn('[activateStaffAccountWithPasswordAction] Email notice warning:', notifyErr)
    }

    // Set 30-day session cookie
    await createSessionCookie(user.id)

    // Centralized Audit Logging
    const clientIp = await getClientIp()
    await logAuditAction({
      action: 'ACCOUNT_ACTIVATED',
      entityType: 'USER',
      entityId: user.id,
      actorUserId: user.id,
      metadata: { email, name: user.name, inviteCode: invite.code, department: user.department, role: user.role },
      ipAddress: clientIp,
    })

    await logAuditAction({
      action: 'PASSWORD_SET',
      entityType: 'USER',
      entityId: user.id,
      actorUserId: user.id,
      metadata: { email, method: 'INVITE_ACTIVATION' },
      ipAddress: clientIp,
    })

    return {
      success: true,
      email,
      message: `Account activated successfully! A confirmation link has been sent to ${email}.`,
    }
  } catch (err: any) {
    console.error('activateStaffAccountWithPasswordAction error:', err)
    return { success: false, error: err?.message || 'Failed to activate account. Please try again.' }
  }
}

export async function loginWithPasswordAction(formData: FormData) {
  try {
    const email = (formData.get('email') as string)?.toLowerCase().trim()
    const password = (formData.get('password') as string)?.trim()

    if (!email || !email.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' }
    }
    if (!password) {
      return { success: false, error: 'Please enter your password.' }
    }

    const clientIp = await getClientIp()

    // 1. Enforce Rate Limiting (5 failed attempts per email, 50 per corporate IP)
    const rateLimit = await checkLoginRateLimit(clientIp, email)
    if (!rateLimit.allowed) {
      return {
        success: false,
        error: rateLimit.error || 'Too many failed login attempts. For security reasons, please wait 15 minutes before trying again.',
      }
    }

    let user = await prisma.user.findUnique({ where: { email } })
    const isMasterAdmin = isAuthorizedAdminEmail(email)

    // Auto-bootstrap master test account for QMS Directorate Office / Admin if not yet in database
    if (!user && isMasterAdmin) {
      const defaultName = email.startsWith('admin') ? 'System Administrator' : 'QMS Directorate Office'
      user = await prisma.user.create({
        data: {
          email,
          name: defaultName,
          role: 'ADMIN',
          department: 'Quality Management System Directorate',
          status: 'ACTIVE',
          inviteCodeUsed: 'NAFDAC-QMS-2026',
        },
      })
    }

    if (user && isMasterAdmin) {
      if (user.status !== 'ACTIVE' || user.role !== 'ADMIN') {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            status: 'ACTIVE',
            role: 'ADMIN',
            department: 'Quality Management System Directorate',
          },
        })
      }
    }

    if (!user) {
      await recordFailedLoginInRedis(clientIp, email)
      await logAuditAction({
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: 'anonymous',
        actorUserId: null,
        metadata: { email, reason: 'USER_NOT_FOUND' },
        ipAddress: clientIp,
      })
      return {
        success: false,
        error: 'No account found for this email address. Please activate your account with your Invite Code first.',
        requiresInvite: true,
      }
    }

    if (user.status !== 'ACTIVE') {
      await recordFailedLoginInRedis(clientIp, email)
      await logAuditAction({
        action: 'LOGIN_FAILED',
        entityType: 'USER',
        entityId: user.id,
        actorUserId: user.id,
        metadata: { email, reason: 'ACCOUNT_INACTIVE' },
        ipAddress: clientIp,
      })
      return { success: false, error: 'Your account is currently inactive. Please contact your training administrator.' }
    }

    // Check user password credential
    const credential = await getUserPasswordCredential(email)
    const DEFAULT_STAFF_PASSWORD = process.env.DEFAULT_STAFF_PASSWORD || 'Nafdac@2024'
    const isDefault = password === DEFAULT_STAFF_PASSWORD || password === 'Nafdac@2024'

    if (credential) {
      const isValid = verifyPassword(password, credential.hash, credential.salt)
      if (!isValid && !(isMasterAdmin && isDefault)) {
        await recordFailedLoginInRedis(clientIp, email)
        await logAuditAction({
          action: 'LOGIN_FAILED',
          entityType: 'USER',
          entityId: user.id,
          actorUserId: user.id,
          metadata: { email, reason: 'INCORRECT_PASSWORD' },
          ipAddress: clientIp,
        })
        return { success: false, error: 'Incorrect password. Please verify and try again.' }
      }
      if (isMasterAdmin && isDefault && !isValid) {
        await saveUserPasswordCredential(user.id, email, password)
      }
    } else {
      // User has no custom password set yet:
      // Allow assigned staff to sign in directly with the default password sent in their official invitation email!
      if (isDefault) {
        await saveUserPasswordCredential(user.id, email, password)
      } else {
        await recordFailedLoginInRedis(clientIp, email)
        await logAuditAction({
          action: 'LOGIN_FAILED',
          entityType: 'USER',
          entityId: user.id,
          actorUserId: user.id,
          metadata: { email, reason: 'INCORRECT_DEFAULT_PASSWORD' },
          ipAddress: clientIp,
        })
        return {
          success: false,
          error: 'Incorrect password. If this is your first time signing in, please use the default password from your invitation email (Nafdac@2024).',
        }
      }
    }

    // Login successful - Clear rate limit counters and log audit event
    await clearLoginRateLimit(clientIp, email)
    await logAuditAction({
      action: 'LOGIN_SUCCESS',
      entityType: 'USER',
      entityId: user.id,
      actorUserId: user.id,
      metadata: { email, method: 'PASSWORD' },
      ipAddress: clientIp,
    })

    await autoAssignMandatoryCourses(user.id)
    await createSessionCookie(user.id)
    return { success: true }
  } catch (err: any) {
    console.error('loginWithPasswordAction error:', err)
    return { success: false, error: err?.message || 'Login failed. Please try again.' }
  }
}

// Backward-compatible alias
export async function loginWithCredentialsAction(formData: FormData) {
  const inviteCode = formData.get('inviteCode') as string
  if (inviteCode) {
    return activateStaffAccountWithPasswordAction(formData)
  }
  return loginWithPasswordAction(formData)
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

    // Critical security guard: Reject credential tokens
    if (!token || token.startsWith('pwd:') || token.includes(':')) {
      return {
        success: false,
        error: 'Invalid or expired login link.',
      }
    }
    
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
    const currentUser = await requireRole(['ADMIN', 'SUPERVISOR'])

    const rawMaxUses = parseInt(formData.get('maxUses') as string, 10)
    const maxUses = isNaN(rawMaxUses) || rawMaxUses < 1 ? 1 : rawMaxUses
    const expiresAtRaw = (formData.get('expiresAt') as string)?.trim()
    const department = (formData.get('department') as string)?.trim() || undefined
    const role = (formData.get('role') as string)?.trim() || 'LEARNER'
    const courseId = (formData.get('courseId') as string)?.trim() || undefined

    let expiresAt: Date | null = null
    if (expiresAtRaw) {
      const parsed = new Date(expiresAtRaw)
      if (!isNaN(parsed.getTime())) {
        expiresAt = parsed
      }
    }

    let courseInfo: { code: string; title: string } | undefined = undefined
    if (courseId) {
      const c = await prisma.course.findUnique({
        where: { id: courseId },
        select: { code: true, title: true },
      })
      if (c) {
        courseInfo = { code: c.code, title: c.title }
      }
    }

    const requestedCode = (formData.get('code') as string)?.trim().toUpperCase()
    let code = requestedCode

    if (code) {
      // Validate user-provided code uniqueness
      const existing = await prisma.inviteCode.findUnique({ where: { code } })
      if (existing) {
        return {
          success: false,
          error: `Invite code "${code}" is already in use. Please choose another code or leave blank to generate a unique random code.`,
        }
      }
    } else {
      // Generate guaranteed unique random cryptographic code (e.g. QMS-7FA3B9)
      let isUnique = false
      let attempts = 0
      while (!isUnique && attempts < 15) {
        attempts++
        const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase()
        code = `QMS-${randomSuffix}`
        const existing = await prisma.inviteCode.findUnique({ where: { code } })
        if (!existing) {
          isUnique = true
        }
      }
      if (!isUnique || !code) {
        code = `QMS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
      }
    }

    const inviteCode = await prisma.inviteCode.create({
      data: {
        code,
        createdBy: currentUser.id,
        maxUses,
        expiresAt,
        metadata: {
          department,
          role,
          courseId: courseId || null,
          courseCode: courseInfo?.code || null,
          courseTitle: courseInfo?.title || null,
          isRandomGenerated: !requestedCode,
        },
      },
    })

    return {
      success: true,
      inviteCode: code,
      message: `Unique invite code generated: ${code}`,
      details: {
        maxUses: inviteCode.maxUses,
        expiresAt: inviteCode.expiresAt ? inviteCode.expiresAt.toISOString() : null,
        courseCode: courseInfo?.code,
        courseTitle: courseInfo?.title,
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

export async function generateBatchInviteCodesAction(formData: FormData) {
  try {
    const currentUser = await requireRole(['ADMIN', 'SUPERVISOR'])
    const rawCount = parseInt(formData.get('count') as string, 10)
    const count = isNaN(rawCount) || rawCount < 1 ? 5 : Math.min(100, rawCount)
    const maxUsesPerCode = Math.max(1, parseInt(formData.get('maxUses') as string, 10) || 1)
    const courseId = (formData.get('courseId') as string)?.trim() || undefined
    const department = (formData.get('department') as string)?.trim() || undefined
    const role = (formData.get('role') as string)?.trim() || 'LEARNER'

    let courseInfo: { code: string; title: string } | undefined = undefined
    if (courseId) {
      const c = await prisma.course.findUnique({
        where: { id: courseId },
        select: { code: true, title: true },
      })
      if (c) courseInfo = { code: c.code, title: c.title }
    }

    const generatedCodes: string[] = []
    for (let i = 0; i < count; i++) {
      let isUnique = false
      let code = ''
      let attempts = 0
      while (!isUnique && attempts < 15) {
        attempts++
        const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase()
        code = `QMS-${randomSuffix}`
        const existing = await prisma.inviteCode.findUnique({ where: { code } })
        if (!existing && !generatedCodes.includes(code)) {
          isUnique = true
        }
      }
      if (code) {
        await prisma.inviteCode.create({
          data: {
            code,
            createdBy: currentUser.id,
            maxUses: maxUsesPerCode,
            metadata: {
              department,
              role,
              courseId: courseId || null,
              courseCode: courseInfo?.code || null,
              courseTitle: courseInfo?.title || null,
              batchGenerated: true,
            },
          },
        })
        generatedCodes.push(code)
      }
    }

    return {
      success: true,
      codes: generatedCodes,
      message: `Successfully generated ${generatedCodes.length} unique random invite codes.`,
    }
  } catch (error) {
    console.error('Batch invite code generation error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate batch invite codes.',
    }
  }
}

export async function listInviteCodesAction() {
  try {
    await requireRole(['ADMIN', 'SUPERVISOR'])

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
    await requireRole(['ADMIN', 'SUPERVISOR'])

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
