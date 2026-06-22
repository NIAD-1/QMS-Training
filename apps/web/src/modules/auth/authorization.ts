import { redirect } from 'next/navigation'

import type { SessionUser, UserRole } from '@/modules/users/types'

import { getCurrentUser } from './session'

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
