'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { updateUserRoleAction, deactivateUserAction, activateUserAction } from '@/modules/users/actions'
import type { UserRole } from '@/modules/users/types'
import { EditUserModal, type EditableUserData } from '@/components/admin/edit-user-modal'

type Props = {
  user: EditableUserData
}

export function UserAdminActions({ user }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState('')
  const [showRoleSelect, setShowRoleSelect] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  const { id: userId, status, role: currentRole } = user

  async function handleRoleChange(newRole: string) {
    setLoading('role')
    try {
      await updateUserRoleAction(userId, newRole as UserRole)
      setShowRoleSelect(false)
      router.refresh()
    } finally {
      setLoading('')
    }
  }

  async function handleToggleStatus() {
    const action = status === 'ACTIVE' ? 'deactivate' : 'activate'
    setLoading(action)
    try {
      if (action === 'deactivate') {
        await deactivateUserAction(userId)
      } else {
        await activateUserAction(userId)
      }
      router.refresh()
    } finally {
      setLoading('')
    }
  }

  return (
    <>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => setShowEditModal(true)}
          className="button-secondary"
          style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
        >
          ✏️ Edit Profile & Group
        </button>

        {showRoleSelect ? (
          <select
            defaultValue={currentRole}
            onChange={(e) => handleRoleChange(e.target.value)}
            disabled={loading === 'role'}
            style={{ minWidth: '9rem', padding: '0.4rem', borderRadius: '8px' }}
          >
            <option value="LEARNER">Staff</option>
            <option value="SUPERVISOR">Training Officer</option>
            <option value="ADMIN">Administrator</option>
            <option value="AUDITOR">Auditor</option>
          </select>
        ) : (
          <button
            type="button"
            onClick={() => setShowRoleSelect(true)}
            className="button-secondary"
            style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
          >
            Change Role
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleStatus}
          disabled={loading === 'deactivate' || loading === 'activate'}
          className={status === 'ACTIVE' ? 'button-danger' : 'button-primary'}
          style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
        >
          {loading ? 'Saving…' : status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
        </button>
      </div>

      <EditUserModal
        user={user}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
      />
    </>
  )
}
