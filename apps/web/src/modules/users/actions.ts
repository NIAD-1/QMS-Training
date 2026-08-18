'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/modules/auth/authorization'
import type { UserRole } from '@/modules/users/types'
import { logAuditAction } from '@/modules/audit/actions'

export async function createUserAction(formData: FormData) {
  const admin = await requireRole(['ADMIN'])

  const name = (formData.get('name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const role = ((formData.get('role') as string)?.trim() || 'LEARNER') as UserRole
  const department = (formData.get('department') as string)?.trim() || null
  const employeeId = (formData.get('employeeId') as string)?.trim() || null

  if (!name || !email) {
    throw new Error('Name and email are required.')
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      role,
      department,
      employeeId,
      status: 'ACTIVE',
    },
  })

  await logAuditAction({
    action: 'USER_CREATED',
    entityType: 'USER',
    entityId: user.id,
    actorUserId: admin.id,
    metadata: { name, email, role },
  })

  revalidatePath('/admin/users')
}

export async function bulkCreateUsersAction(usersData: { name: string; email: string; role?: UserRole; department?: string; employeeId?: string }[]) {
  const admin = await requireRole(['ADMIN'])

  let createdCount = 0

  for (const item of usersData) {
    if (!item.name || !item.email) continue

    await prisma.user.upsert({
      where: { email: item.email.toLowerCase() },
      create: {
        name: item.name,
        email: item.email.toLowerCase(),
        role: item.role || 'LEARNER',
        department: item.department || null,
        employeeId: item.employeeId || null,
        status: 'ACTIVE',
      },
      update: {
        name: item.name,
        role: item.role || 'LEARNER',
        department: item.department || null,
      },
    })
    createdCount++
  }

  await logAuditAction({
    action: 'USERS_BULK_CREATED',
    entityType: 'USER',
    entityId: admin.id,
    actorUserId: admin.id,
    metadata: { count: createdCount },
  })

  revalidatePath('/admin/users')
  return { success: true, createdCount }
}

export async function updateUserRoleAction(userId: string, role: UserRole) {
  const admin = await requireRole(['ADMIN'])

  await prisma.user.update({
    where: { id: userId },
    data: { role },
  })

  await logAuditAction({
    action: 'USER_ROLE_UPDATED',
    entityType: 'USER',
    entityId: userId,
    actorUserId: admin.id,
    metadata: { role },
  })

  revalidatePath('/admin/users')
  return { success: true }
}

export async function deactivateUserAction(userId: string) {
  const admin = await requireRole(['ADMIN'])

  await prisma.user.update({
    where: { id: userId },
    data: { status: 'INACTIVE' },
  })

  await logAuditAction({
    action: 'USER_DEACTIVATED',
    entityType: 'USER',
    entityId: userId,
    actorUserId: admin.id,
  })

  revalidatePath('/admin/users')
  return { success: true }
}

export async function activateUserAction(userId: string) {
  const admin = await requireRole(['ADMIN'])

  await prisma.user.update({
    where: { id: userId },
    data: { status: 'ACTIVE' },
  })

  await logAuditAction({
    action: 'USER_ACTIVATED',
    entityType: 'USER',
    entityId: userId,
    actorUserId: admin.id,
  })

  revalidatePath('/admin/users')
  return { success: true }
}
