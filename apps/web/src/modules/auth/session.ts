import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { adminAuth, adminDb } from '@/lib/firebase-admin'
import type { SessionUser, UserRole, PortalUser } from '@/modules/users/types'

const SESSION_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'qms_session'
const SESSION_EXPIRY_MS = 5 * 24 * 60 * 60 * 1000 // 5 days

export async function createSessionCookie(idToken: string) {
  'use server'

  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: SESSION_EXPIRY_MS,
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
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
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionCookie) {
    return null
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true)
    const uid = decoded.uid

    const userDoc = await adminDb.collection('users').doc(uid).get()

    if (!userDoc.exists) {
      return null
    }

    const data = userDoc.data() as PortalUser

    if (data.status !== 'ACTIVE') {
      return null
    }

    return {
      id: uid,
      name: data.name,
      email: data.email,
      role: data.role,
      title: data.title,
      department: data.department,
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
