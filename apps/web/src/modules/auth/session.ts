import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { prisma } from '@/lib/prisma'
import type { SessionUser, UserRole } from '@/modules/users/types'

import crypto from 'crypto'

const SESSION_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'qms_session'
// 8-hour working shift session expiration for ISO 9001 and government access control compliance
const DEFAULT_SESSION_HOURS = 8
const SESSION_EXPIRY_MS =
  (process.env.SESSION_EXPIRY_HOURS
    ? parseInt(process.env.SESSION_EXPIRY_HOURS, 10)
    : DEFAULT_SESSION_HOURS) *
  60 *
  60 *
  1000

export async function createSessionCookie(userId: string) {
  'use server'

  const sessionToken = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_EXPIRY_MS)

  await prisma.session.create({
    data: {
      sessionToken,
      userId,
      expiresAt,
    },
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_EXPIRY_MS / 1000,
  })
}

export async function clearSessionCookie() {
  'use server'

  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (sessionToken) {
    try {
      await prisma.session.deleteMany({
        where: { sessionToken },
      })
    } catch {
      // Ignore deletion error on logout
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME)
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) {
    return null
  }

  try {
    const session = await prisma.session.findUnique({
      where: { sessionToken },
      include: { user: true },
    })

    if (!session || !session.user || session.expiresAt < new Date() || session.user.status !== 'ACTIVE') {
      return null
    }

    const user = session.user

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as UserRole,
      title: user.department ? `${user.department} Staff` : 'Staff',
      department: user.department || 'General',
    }
  } catch {
    return null
  }
})

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  return user
}

export async function requireRole(allowedRoles: UserRole[]): Promise<SessionUser> {
  const user = await requireUser()

  if (!allowedRoles.includes(user.role)) {
    redirect('/dashboard')
  }

  return user
}

export function hasAccess(user: SessionUser, allowedRoles: UserRole[]) {
  return allowedRoles.includes(user.role)
}
