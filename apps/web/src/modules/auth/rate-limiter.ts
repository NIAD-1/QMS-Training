import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

const MAX_FAILED_ATTEMPTS_PER_EMAIL = 5
const MAX_FAILED_ATTEMPTS_PER_IP = 50 // Accommodates corporate NAT / office Wi-Fi with 350+ staff
const MAX_FAILED_INVITE_ATTEMPTS = 15
const WINDOW_MINUTES = 15
const WINDOW_MS = WINDOW_MINUTES * 60 * 1000

export type RateLimitResult = {
  allowed: boolean
  remainingAttempts: number
  retryAfterMinutes?: number
  error?: string
}

/**
 * Extracts the real client IP address from request headers.
 * Supports Vercel edge headers, Cloudflare, standard proxies, and local development.
 */
export async function getClientIp(): Promise<string> {
  try {
    const reqHeaders = await headers()
    const forwarded = reqHeaders.get('x-forwarded-for')
    if (forwarded) {
      return forwarded.split(',')[0].trim()
    }
    return (
      reqHeaders.get('x-nf-client-connection-ip') ||
      reqHeaders.get('x-vercel-forwarded-for') ||
      reqHeaders.get('x-real-ip') ||
      reqHeaders.get('cf-connecting-ip') ||
      '127.0.0.1'
    )
  } catch {
    return '127.0.0.1'
  }
}

/**
 * Checks if the account or client IP is currently rate-limited from logging in.
 * Uses account-level throttling (5 attempts per email) and high-threshold IP throttling (50 per IP)
 * to ensure that corporate office networks sharing a single NAT gateway are never locked out.
 */
export async function checkLoginRateLimit(ip: string, email?: string): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN
  const normalizedEmail = email?.toLowerCase().trim()

  // 1. Upstash Redis driver if credentials are provided
  if (upstashUrl && upstashToken) {
    try {
      // Check email-level throttling first
      if (normalizedEmail) {
        const emailKey = `ratelimit:login:email:${normalizedEmail}`
        const emailRes = await fetch(`${upstashUrl}/get/${encodeURIComponent(emailKey)}`, {
          headers: { Authorization: `Bearer ${upstashToken}` },
          cache: 'no-store',
        })
        if (emailRes.ok) {
          const emailData = await emailRes.json()
          const emailCount = parseInt(emailData.result || '0', 10)
          if (emailCount >= MAX_FAILED_ATTEMPTS_PER_EMAIL) {
            return {
              allowed: false,
              remainingAttempts: 0,
              retryAfterMinutes: WINDOW_MINUTES,
              error: `Too many failed login attempts for this account. For security reasons, please wait ${WINDOW_MINUTES} minutes before trying again.`,
            }
          }
        }
      }

      // Check IP-level throttling (anti-botnet protection)
      const ipKey = `ratelimit:login:ip:${ip}`
      const ipRes = await fetch(`${upstashUrl}/get/${encodeURIComponent(ipKey)}`, {
        headers: { Authorization: `Bearer ${upstashToken}` },
        cache: 'no-store',
      })
      if (ipRes.ok) {
        const ipData = await ipRes.json()
        const ipCount = parseInt(ipData.result || '0', 10)
        if (ipCount >= MAX_FAILED_ATTEMPTS_PER_IP) {
          return {
            allowed: false,
            remainingAttempts: 0,
            retryAfterMinutes: WINDOW_MINUTES,
            error: `Too many failed attempts from this network. For security reasons, please wait ${WINDOW_MINUTES} minutes before trying again.`,
          }
        }
        return {
          allowed: true,
          remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS_PER_EMAIL),
        }
      }
    } catch (redisErr) {
      console.warn('[RateLimiter] Upstash check failed, falling back to database:', redisErr)
    }
  }

  // 2. Persistent Database Fallback
  try {
    const windowStart = new Date(Date.now() - WINDOW_MS)

    // Check account-specific failed attempts
    if (normalizedEmail) {
      const emailFailedCount = await prisma.auditLog.count({
        where: {
          action: 'LOGIN_FAILED',
          createdAt: { gte: windowStart },
          metadata: {
            path: ['email'],
            equals: normalizedEmail,
          },
        },
      })

      if (emailFailedCount >= MAX_FAILED_ATTEMPTS_PER_EMAIL) {
        return {
          allowed: false,
          remainingAttempts: 0,
          retryAfterMinutes: WINDOW_MINUTES,
          error: `Too many failed login attempts for this account. For security reasons, please wait ${WINDOW_MINUTES} minutes before trying again.`,
        }
      }
    }

    // Check IP-level failed attempts (broad network threshold)
    const ipFailedCount = await prisma.auditLog.count({
      where: {
        action: 'LOGIN_FAILED',
        ipAddress: ip,
        createdAt: { gte: windowStart },
      },
    })

    if (ipFailedCount >= MAX_FAILED_ATTEMPTS_PER_IP) {
      return {
        allowed: false,
        remainingAttempts: 0,
        retryAfterMinutes: WINDOW_MINUTES,
        error: `Too many failed login attempts from this network. Please wait ${WINDOW_MINUTES} minutes before trying again.`,
      }
    }

    return {
      allowed: true,
      remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS_PER_EMAIL),
    }
  } catch (dbErr) {
    console.warn('[RateLimiter] Fallback query error:', dbErr)
    return { allowed: true, remainingAttempts: MAX_FAILED_ATTEMPTS_PER_EMAIL }
  }
}

/**
 * Records a failed login attempt in Upstash Redis (if enabled).
 */
export async function recordFailedLoginInRedis(ip: string, email?: string): Promise<void> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!upstashUrl || !upstashToken) return

  const normalizedEmail = email?.toLowerCase().trim()
  const pipeline: [string, ...string[]][] = [
    ['INCR', `ratelimit:login:ip:${ip}`],
    ['EXPIRE', `ratelimit:login:ip:${ip}`, String(WINDOW_MINUTES * 60)],
  ]

  if (normalizedEmail) {
    pipeline.push(
      ['INCR', `ratelimit:login:email:${normalizedEmail}`],
      ['EXPIRE', `ratelimit:login:email:${normalizedEmail}`, String(WINDOW_MINUTES * 60)]
    )
  }

  try {
    await fetch(`${upstashUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pipeline),
      cache: 'no-store',
    })
  } catch (err) {
    console.warn('[RateLimiter] Failed to record attempt in Redis:', err)
  }
}

/**
 * Clears the failed login count upon a successful authentication.
 */
export async function clearLoginRateLimit(ip: string, email?: string): Promise<void> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!upstashUrl || !upstashToken) return

  const normalizedEmail = email?.toLowerCase().trim()
  try {
    if (normalizedEmail) {
      await fetch(`${upstashUrl}/del/${encodeURIComponent(`ratelimit:login:email:${normalizedEmail}`)}`, {
        headers: { Authorization: `Bearer ${upstashToken}` },
        cache: 'no-store',
      })
    }
  } catch {
    // Ignore cleanup error
  }
}

/**
 * Checks if an IP is brute-forcing invite codes.
 */
export async function checkInviteRateLimit(ip: string): Promise<RateLimitResult> {
  try {
    const windowStart = new Date(Date.now() - WINDOW_MS)
    const failedInvites = await prisma.auditLog.count({
      where: {
        action: 'INVITE_CODE_INVALID',
        ipAddress: ip,
        createdAt: { gte: windowStart },
      },
    })

    if (failedInvites >= MAX_FAILED_INVITE_ATTEMPTS) {
      return {
        allowed: false,
        remainingAttempts: 0,
        retryAfterMinutes: WINDOW_MINUTES,
        error: 'Too many invalid invite code attempts. Please wait 15 minutes before trying again.',
      }
    }
    return {
      allowed: true,
      remainingAttempts: Math.max(0, MAX_FAILED_INVITE_ATTEMPTS - failedInvites),
    }
  } catch {
    return { allowed: true, remainingAttempts: MAX_FAILED_INVITE_ATTEMPTS }
  }
}
