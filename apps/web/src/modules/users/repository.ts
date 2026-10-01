import { prisma } from '@/lib/prisma'
import type { PortalUser, UserRole } from './types'

function mapUser(u: any): PortalUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as UserRole,
    title: u.department ? `${u.department} Staff` : 'Staff',
    department: u.department || 'General',
    status: u.status,
    managerId: u.managerId || null,
    employeeId: u.employeeId || null,
    createdAt: u.createdAt ? u.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: u.updatedAt ? u.updatedAt.toISOString() : new Date().toISOString(),
  }
}

export async function getUserById(userId: string): Promise<PortalUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user) return null
  return mapUser(user)
}

export async function getUserByEmail(email: string): Promise<PortalUser | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  })

  if (!user) return null
  return mapUser(user)
}

export async function getAllUsers(): Promise<PortalUser[]> {
  try {
    const users = await prisma.user.findMany({
      orderBy: { name: 'asc' },
    })

    return users.map(mapUser)
  } catch (err) {
    console.error('[getAllUsers] Error:', err)
    return []
  }
}

export async function getUsersByDepartment(department: string): Promise<PortalUser[]> {
  const users = await prisma.user.findMany({
    where: { department, status: 'ACTIVE' },
    orderBy: { name: 'asc' },
  })

  return users.map(mapUser)
}

export async function getUsersByRole(role: UserRole): Promise<PortalUser[]> {
  const users = await prisma.user.findMany({
    where: { role, status: 'ACTIVE' },
    orderBy: { name: 'asc' },
  })

  return users.map(mapUser)
}

export async function getTeamMembers(managerId: string): Promise<PortalUser[]> {
  const users = await prisma.user.findMany({
    where: { managerId, status: 'ACTIVE' },
    orderBy: { name: 'asc' },
  })

  return users.map(mapUser)
}

export async function getDepartments(): Promise<string[]> {
  const departments = await prisma.user.findMany({
    where: { status: 'ACTIVE', department: { not: null } },
    select: { department: true },
    distinct: ['department'],
  })

  return departments
    .map((d) => d.department)
    .filter((d): d is string => Boolean(d))
    .sort()
}

export async function createUser(userId: string, data: Omit<PortalUser, 'id' | 'createdAt' | 'updatedAt'>) {
  return prisma.user.create({
    data: {
      id: userId,
      name: data.name,
      email: data.email,
      role: data.role,
      department: data.department,
      status: data.status,
      managerId: data.managerId,
      employeeId: data.employeeId,
    },
  })
}

export async function updateUser(userId: string, data: Partial<PortalUser>) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.email && { email: data.email }),
      ...(data.role && { role: data.role }),
      ...(data.department && { department: data.department }),
      ...(data.status && { status: data.status }),
      ...(data.managerId !== undefined && { managerId: data.managerId }),
      ...(data.employeeId !== undefined && { employeeId: data.employeeId }),
    },
  })
}

export async function getPortalUserById(userId: string) {
  return getUserById(userId)
}
