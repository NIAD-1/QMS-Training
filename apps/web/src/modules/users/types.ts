export const userRoles = ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'] as const

export type UserRole = (typeof userRoles)[number]

export type PortalUser = {
  id: string
  name: string
  email: string
  role: UserRole
  title: string
  department: string
  status: 'ACTIVE' | 'INACTIVE'
  managerId?: string | null
  employeeId?: string | null
  createdAt: string
  updatedAt: string
}

export type SessionUser = {
  id: string
  name: string
  email: string
  role: UserRole
  title: string
  department: string
}
