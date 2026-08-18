'use server'

import { z } from 'zod'
import crypto from 'crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { createSessionCookie, clearSessionCookie } from './session'

// Domain restriction for NAFDAC
const ALLOWED_DOMAIN = 'nafdac.gov.ng'

// Validation schemas
const requestMagicLinkSchema = z.object({
  email: z.string().email('Invalid email address'),
  inviteCode: z.string().optional(),
})

const verifyMagicLinkSchema = z.object({
  token: z.string().min(1, 'Token is required'),
})

const generateInviteCodeSchema = z.object({
  maxUses: z.number().int().positive().default(1),
  expiresAt: z.string().datetime().optional(),
  metadata: z.object({
    department: z.string().optional(),
    role: z.string().optional(),
  }).optional(),
})

/**
 * Generate a secure random token
 */
function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Validate email domain
 */
function isValidNafdacEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)
}

/**
 * Request a magic link for passwordless login
 */
export async function requestMagicLinkAction(formData: FormData) {
  try {
    const rawInput = {
      email: formData.get('email') as string,
      inviteCode: formData.get('inviteCode') as string | undefined,
    }
    
    const validated = requestMagicLinkSchema.parse(rawInput)
    const email = validated.email.toLowerCase().trim()
    
    // Security: Only allow NAFDAC emails
    if (!isValidNafdacEmail(email)) {
      return {
        success: false,
        error: `Only @${ALLOWED_DOMAIN} email addresses are allowed.`,
      }
    }
    
    // Check invite code if provided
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
      
      if (inviteCode.expiresAt && new Date(inviteCode.expiresAt) < new Date()) {
        return {
          success: false,
          error: 'This invite code has expired.',
        }
      }
      
      inviteCodeValid = true
    }
    
    // Generate magic token
    const token = generateSecureToken()
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
    
    // Revoke any existing unused tokens for this email
    await prisma.magicToken.updateMany({
      where: {
        email,
        used: false,
      },
      data: { used: true },
    })
    
    // Create new magic token
    await prisma.magicToken.create({
      data: {
        email,
        token,
        expiresAt,
        used: false,
      },
    })
    
    // Generate magic link
    const magicLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/verify?token=${token}&email=${encodeURIComponent(email)}`
    
    // Queue email notification
    await queueEmailNotification({
      recipientEmail: email,
      subject: 'NAFDAC QMS Academy - Login Link',
      body: `
        <h2>Welcome to NAFDAC QMS Academy</h2>
        <p>Click the link below to log in (valid for 15 minutes):</p>
        <a href="${magicLink}" style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; margin: 20px 0;">Log In to NAFDAC QMS Academy</a>
        <p>If you didn't request this link, please ignore this email.</p>
        <p><strong>Security Note:</strong> This link can only be used once and will expire in 15 minutes.</p>
        <hr/>
        <p style="color: #666; font-size: 12px;">NAFDAC Quality Management System Academy</p>
      `,
      metadata: { type: 'MAGIC_LINK', email },
    })
    
    // If invite code was used, increment counter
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
    console.error('Magic link request error:', error)
    return {
      success: false,
      error: 'Failed to send login link. Please try again.',
    }
  }
}

/**
 * Verify magic link and create session
 */
export async function verifyMagicLinkAction(formData: FormData) {
  try {
    const rawInput = {
      token: formData.get('token') as string,
    }
    
    const validated = verifyMagicLinkSchema.parse(rawInput)
    const token = validated.token.trim()
    
    // Find and validate token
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
      // Mark as used to prevent reuse
      await prisma.magicToken.update({
        where: { id: magicToken.id },
        data: { used: true },
      })
      
      return {
        success: false,
        error: 'This login link has expired.',
      }
    }
    
    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { email: magicToken.email },
    })
    
    // If user doesn't exist, create them automatically
    if (!user) {
      const emailParts = magicToken.email.split('@')[0]
      const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
      
      user = await prisma.user.create({
        data: {
          email: magicToken.email,
          name: displayName,
          role: 'LEARNER', // Default role
          status: 'ACTIVE',
        },
      })
      
      // Link token to user
      await prisma.magicToken.update({
        where: { id: magicToken.id },
        data: { userId: user.id },
      })
    }
    
    // Mark token as used
    await prisma.magicToken.update({
      where: { id: magicToken.id },
      data: { used: true },
    })
    
    // Create Firebase custom token for session
    const { adminAuth } = await import('@/lib/firebase-admin')
    const firebaseToken = await adminAuth.createCustomToken(user.id)
    
    // Create session cookie
    await createSessionCookie(firebaseToken)
    
    // Log audit event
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
    console.error('Magic link verification error:', error)
    return {
      success: false,
      error: 'Failed to verify login link. Please try again.',
    }
  }
}

/**
 * Generate invite code (Admin only)
 */
export async function generateInviteCodeAction(formData: FormData) {
  try {
    const rawInput = {
      maxUses: parseInt(formData.get('maxUses') as string) || 1,
      expiresAt: formData.get('expiresAt') as string | undefined,
      department: formData.get('department') as string | undefined,
      role: formData.get('role') as string | undefined,
    }
    
    const validated = generateInviteCodeSchema.parse({
      maxUses: rawInput.maxUses,
      expiresAt: rawInput.expiresAt,
      metadata: {
        department: rawInput.department,
        role: rawInput.role,
      },
    })
    
    // Generate unique code
    const code = crypto.randomBytes(8).toString('hex').toUpperCase()
    
    const inviteCode = await prisma.inviteCode.create({
      data: {
        code,
        createdBy: 'SYSTEM', // Should be replaced with actual admin ID from session
        maxUses: validated.maxUses,
        expiresAt: validated.expiresAt ? new Date(validated.expiresAt) : null,
        metadata: validated.metadata,
      },
    })
    
    return {
      success: true,
      inviteCode: code,
      message: `Invite code generated: ${code}`,
      details: {
        maxUses: inviteCode.maxUses,
        expiresAt: inviteCode.expiresAt,
      },
    }
  } catch (error) {
    console.error('Invite code generation error:', error)
    return {
      success: false,
      error: 'Failed to generate invite code.',
    }
  }
}

/**
 * List active invite codes (Admin only)
 */
export async function listInviteCodesAction() {
  try {
    const inviteCodes = await prisma.inviteCode.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: {
        createdByUser: true,
      },
    })
    
    return {
      success: true,
      inviteCodes,
    }
  } catch (error) {
    console.error('List invite codes error:', error)
    return {
      success: false,
      error: 'Failed to retrieve invite codes.',
    }
  }
}

/**
 * Revoke invite code (Admin only)
 */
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
