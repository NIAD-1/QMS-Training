import type { UserRole } from '@/modules/users/types'

export type PortalHref = '/dashboard' | '/courses' | '/notifications' | '/certificates' | '/profile' | '/team' | '/admin' | '/admin/users' | '/reporting' | '/audit'

export type PortalLink = {
  href: PortalHref
  label: string
  description: string
  roles: UserRole[]
}

export const portalLinks: PortalLink[] = [
  {
    href: '/dashboard',
    label: 'Home',
    description: 'Role-based training modules and current activity.',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    href: '/courses',
    label: 'My Training',
    description: 'Course modules, videos, live sessions, and assessments.',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    href: '/notifications',
    label: 'Notifications',
    description: 'Assignments, live training, reminders, and recording alerts.',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    href: '/certificates',
    label: 'Certificates',
    description: 'Earned certificates and verification records.',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    href: '/profile',
    label: 'My Profile',
    description: 'Manage your official name, email address, and directorate.',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    href: '/team',
    label: 'Team',
    description: 'Monitor team completion and overdue training.',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    href: '/admin',
    label: 'Administration',
    description: 'Course authoring, assignments, and platform operations.',
    roles: ['ADMIN', 'SUPERVISOR'],
  },
  {
    href: '/admin/users',
    label: 'User Management',
    description: 'Staff accounts, roles, and department assignments.',
    roles: ['ADMIN'],
  },
  {
    href: '/reporting',
    label: 'Reporting',
    description: 'Completion rates, compliance metrics, and department reports.',
    roles: ['ADMIN', 'SUPERVISOR', 'AUDITOR'],
  },
  {
    href: '/audit',
    label: 'Audit Trail',
    description: 'Evidence retrieval and compliance verification.',
    roles: ['ADMIN', 'AUDITOR'],
  },
]

export function getPortalLinksForRole(role: UserRole) {
  return portalLinks.filter((link) => link.roles.includes(role))
}
