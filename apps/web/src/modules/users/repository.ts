import { adminDb } from '@/lib/firebase-admin'
import type { PortalUser, UserRole } from './types'

export async function getUserById(userId: string): Promise<PortalUser | null> {
  const doc = await adminDb.collection('users').doc(userId).get()

  if (!doc.exists) {
    return null
  }

  return { id: doc.id, ...doc.data() } as PortalUser
}

export async function getUserByEmail(email: string): Promise<PortalUser | null> {
  const snapshot = await adminDb
    .collection('users')
    .where('email', '==', email)
    .limit(1)
    .get()

  if (snapshot.empty) {
    return null
  }

  const doc = snapshot.docs[0]
  return { id: doc.id, ...doc.data() } as PortalUser
}

export async function getAllUsers(): Promise<PortalUser[]> {
  const snapshot = await adminDb
    .collection('users')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as PortalUser)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function getUsersByDepartment(department: string): Promise<PortalUser[]> {
  const snapshot = await adminDb
    .collection('users')
    .where('department', '==', department)
    .where('status', '==', 'ACTIVE')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as PortalUser)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function getUsersByRole(role: UserRole): Promise<PortalUser[]> {
  const snapshot = await adminDb
    .collection('users')
    .where('role', '==', role)
    .where('status', '==', 'ACTIVE')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as PortalUser)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function getTeamMembers(managerId: string): Promise<PortalUser[]> {
  const snapshot = await adminDb
    .collection('users')
    .where('managerId', '==', managerId)
    .where('status', '==', 'ACTIVE')
    .get()

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }) as PortalUser)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function getDepartments(): Promise<string[]> {
  const snapshot = await adminDb
    .collection('users')
    .where('status', '==', 'ACTIVE')
    .get()

  const departments = new Set<string>()
  snapshot.docs.forEach((doc) => {
    const dept = doc.data().department
    if (dept) departments.add(dept)
  })

  return Array.from(departments).sort()
}

export async function createUser(userId: string, data: Omit<PortalUser, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  await adminDb.collection('users').doc(userId).set({
    ...data,
    createdAt: now,
    updatedAt: now,
  })
}

export async function updateUser(userId: string, data: Partial<PortalUser>) {
  await adminDb.collection('users').doc(userId).update({
    ...data,
    updatedAt: new Date().toISOString(),
  })
}

export async function getPortalUserById(userId: string) {
  return getUserById(userId)
}
