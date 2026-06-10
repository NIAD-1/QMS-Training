import type { UserRole } from '@/modules/users/types'

export function RoleBadge({ role }: { role: UserRole }) {
  const labels: Record<UserRole, string> = {
    LEARNER: 'Staff',
    SUPERVISOR: 'Training Officer',
    ADMIN: 'Administrator',
    AUDITOR: 'Auditor',
  }

  return (
    <span className="role-badge" data-role={role}>
      {labels[role]}
    </span>
  )
}
