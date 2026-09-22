'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireRole, requireUser } from '@/modules/auth/authorization'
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

export async function updateUserAction(data: {
  userId: string
  name: string
  email?: string
  department?: string | null
  role?: UserRole
  status?: 'ACTIVE' | 'INACTIVE'
}) {
  const admin = await requireRole(['ADMIN'])

  if (!data.userId || !data.name) {
    throw new Error('User ID and Name are required.')
  }

  const cleanName = data.name.trim()
  const cleanEmail = data.email ? data.email.trim().toLowerCase() : undefined

  if (cleanEmail) {
    const existing = await prisma.user.findFirst({
      where: {
        email: { equals: cleanEmail, mode: 'insensitive' },
        id: { not: data.userId },
      },
    })
    if (existing) {
      throw new Error(`Email ${cleanEmail} is already registered to another staff member.`)
    }
  }

  const updated = await prisma.user.update({
    where: { id: data.userId },
    data: {
      name: cleanName,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      ...(data.department !== undefined ? { department: data.department ? data.department.trim() : null } : {}),
      ...(data.role ? { role: data.role } : {}),
      ...(data.status ? { status: data.status } : {}),
    },
  })

  await logAuditAction({
    action: 'USER_UPDATED',
    entityType: 'USER',
    entityId: data.userId,
    actorUserId: admin.id,
    metadata: {
      name: cleanName,
      email: cleanEmail,
      department: data.department,
      role: data.role,
      status: data.status,
    },
  })

  revalidatePath('/admin/users')
  revalidatePath('/reporting')
  revalidatePath('/certificates')
  return { success: true, user: updated }
}

export async function updateMyProfileAction(data: {
  name: string
  email: string
  department: string
}) {
  const sessionUser = await requireUser()

  const cleanName = data.name.trim()
  const cleanEmail = data.email.trim().toLowerCase()
  const cleanDepartment = data.department.trim()

  if (!cleanName || cleanName.length < 2) {
    return { success: false, error: 'Please provide a valid full name.' }
  }

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Please provide a valid official email address.' }
  }

  // Check if changing email to an address already taken by someone else
  if (cleanEmail !== sessionUser.email.toLowerCase()) {
    const existing = await prisma.user.findFirst({
      where: {
        email: { equals: cleanEmail, mode: 'insensitive' },
        id: { not: sessionUser.id },
      },
    })
    if (existing) {
      return { success: false, error: 'This email address is already registered to another officer.' }
    }
  }

  const updated = await prisma.user.update({
    where: { id: sessionUser.id },
    data: {
      name: cleanName,
      email: cleanEmail,
      department: cleanDepartment || null,
    },
  })

  await logAuditAction({
    action: 'USER_PROFILE_UPDATED',
    entityType: 'USER',
    entityId: sessionUser.id,
    actorUserId: sessionUser.id,
    metadata: {
      oldName: sessionUser.name,
      newName: cleanName,
      oldEmail: sessionUser.email,
      newEmail: cleanEmail,
      oldDepartment: sessionUser.department,
      newDepartment: cleanDepartment,
    },
  })

  revalidatePath('/profile')
  revalidatePath('/dashboard')
  revalidatePath('/certificates')
  revalidatePath('/reporting')
  revalidatePath('/admin/users')

  return {
    success: true,
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      department: updated.department,
    },
    message: 'Profile updated successfully! All course records, verified certificates, and compliance transcripts now reflect your updated credentials.',
  }
}

export async function bulkAssignUserGroupAction(userIds: string[], groupName: string) {
  const admin = await requireRole(['ADMIN'])

  if (!Array.isArray(userIds) || userIds.length === 0 || !groupName) {
    throw new Error('User IDs and Target Group Name are required.')
  }

  const trimmedGroup = groupName.trim()

  await prisma.user.updateMany({
    where: { id: { in: userIds } },
    data: { department: trimmedGroup },
  })

  await logAuditAction({
    action: 'USER_GROUP_ASSIGNED',
    entityType: 'USER',
    entityId: admin.id,
    actorUserId: admin.id,
    metadata: { count: userIds.length, group: trimmedGroup },
  })

  revalidatePath('/admin/users')
  revalidatePath('/reporting')
  return { success: true, count: userIds.length }
}

