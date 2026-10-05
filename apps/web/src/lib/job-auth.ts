import { NextRequest } from 'next/server'
import crypto from 'crypto'
import { getCurrentUser } from '@/modules/auth/session'

function timingSafeMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false
  const providedBuf = Buffer.from(provided)
  const expectedBuf = Buffer.from(expected)
  if (providedBuf.length !== expectedBuf.length) return false
  return crypto.timingSafeEqual(providedBuf, expectedBuf)
}

/**
 * Validates that the request to a background job or cron endpoint
 * is authorized by either a valid CRON_SECRET / JOB_SECRET token
 * or an active authenticated session with the ADMIN role.
 */
export async function verifyJobAuthorization(request: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET
  const jobSecret = process.env.JOB_SECRET

  const authHeader = request.headers.get('authorization')
  const bearerToken = authHeader ? authHeader.replace(/^Bearer\s+/i, '').trim() : ''
  const xJobSecret = request.headers.get('x-job-secret')?.trim() || ''
  const xCronSecret = request.headers.get('x-cron-secret')?.trim() || ''

  const providedSecret = xCronSecret || xJobSecret || bearerToken

  if (providedSecret) {
    if (cronSecret && timingSafeMatch(providedSecret, cronSecret)) {
      return true
    }
    if (jobSecret && timingSafeMatch(providedSecret, jobSecret)) {
      return true
    }
  }

  // Fallback: Check if an authenticated user with ADMIN role is executing the job manually
  try {
    const user = await getCurrentUser()
    if (user && user.role === 'ADMIN') {
      return true
    }
  } catch {
    // Session lookup failed or unauthenticated
  }

  return false
}
