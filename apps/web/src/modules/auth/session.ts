import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { prisma } from '@/lib/prisma'
import type { SessionUser, UserRole } from '@/modules/users/types'

const SESSION_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'qms_session'
const SESSION_EXPIRY_MS = 5 * 24 * 60 * 60 * 1000 // 5 days

export async function createSessionCookie(userId: string) {
  'use server'

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, userId, {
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
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies()
  const userId = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!userId) {
    return null
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user || user.status !== 'ACTIVE') {
      return null
    }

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
