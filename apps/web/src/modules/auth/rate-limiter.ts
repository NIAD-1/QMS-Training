import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

const MAX_FAILED_ATTEMPTS = 5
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
 * Supports Netlify edge headers, Cloudflare, standard proxies, and local development.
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
      reqHeaders.get('x-real-ip') ||
      reqHeaders.get('cf-connecting-ip') ||
      '127.0.0.1'
    )
  } catch {
    return '127.0.0.1'
  }
}

/**
 * Checks if the client IP is currently rate-limited from logging in.
 * Supports Upstash Redis REST API if credentials are present in env,
 * with seamless fallback to persistent database audit log query.
 */
export async function checkLoginRateLimit(ip: string): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN

  // 1. Upstash Redis driver if credentials are provided
  if (upstashUrl && upstashToken) {
    try {
      const key = `ratelimit:login:fail:${ip}`
      const res = await fetch(`${upstashUrl}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${upstashToken}` },
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        const count = parseInt(data.result || '0', 10)
        if (count >= MAX_FAILED_ATTEMPTS) {
          return {
            allowed: false,
            remainingAttempts: 0,
            retryAfterMinutes: WINDOW_MINUTES,
            error: `Too many failed login attempts. For security reasons, please wait ${WINDOW_MINUTES} minutes before trying again.`,
          }
        }
        return {
          allowed: true,
          remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - count),
        }
      }
    } catch (redisErr) {
      console.warn('[RateLimiter] Upstash check failed, falling back to database:', redisErr)
    }
  }

  // 2. Persistent Database Fallback (Zero external Redis dependency required)
  try {
    const windowStart = new Date(Date.now() - WINDOW_MS)
    const failedCount = await prisma.auditLog.count({
      where: {
        action: 'LOGIN_FAILED',
        ipAddress: ip,
        createdAt: { gte: windowStart },
      },
    })

    if (failedCount >= MAX_FAILED_ATTEMPTS) {
      return {
        allowed: false,
        remainingAttempts: 0,
        retryAfterMinutes: WINDOW_MINUTES,
        error: `Too many failed login attempts. For security reasons, your IP address is temporarily locked. Please wait ${WINDOW_MINUTES} minutes before trying again.`,
      }
    }

    return {
      allowed: true,
      remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - failedCount),
    }
  } catch (dbErr) {
    console.warn('[RateLimiter] Fallback query error:', dbErr)
    // Fail-open on database error so legitimate users aren't locked out by database outages
    return { allowed: true, remainingAttempts: MAX_FAILED_ATTEMPTS }
  }
}

/**
 * Records a failed login attempt in Upstash Redis (if enabled).
 */
export async function recordFailedLoginInRedis(ip: string): Promise<void> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!upstashUrl || !upstashToken) return

  try {
    const key = `ratelimit:login:fail:${ip}`
    await fetch(`${upstashUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, WINDOW_MINUTES * 60],
      ]),
      cache: 'no-store',
    })
  } catch (err) {
    console.warn('[RateLimiter] Failed to record attempt in Redis:', err)
  }
}

/**
 * Clears the failed login count upon a successful authentication.
 */
export async function clearLoginRateLimit(ip: string): Promise<void> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!upstashUrl || !upstashToken) return

  try {
    const key = `ratelimit:login:fail:${ip}`
    await fetch(`${upstashUrl}/del/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${upstashToken}` },
      cache: 'no-store',
    })
  } catch {
    // Ignore cleanup error
  }
}
