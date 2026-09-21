import Link from 'next/link'
import { requireRole } from '@/modules/auth/authorization'
import { getAllUsers, getDepartments } from '@/modules/users/repository'
import { createUserAction } from '@/modules/users/actions'
import { formatDirectorateName } from '@/lib/constants/directorates'
import { UserAdminActions } from './user-admin-actions'
import { CsvUploadClient } from './csv-upload-client'

export default async function AdminUsersPage() {
  await requireRole(['ADMIN'])

  const users = await getAllUsers()
  const departments = await getDepartments()

  const grouped = new Map<string, typeof users>()
  users.forEach((u) => {
    const dept = u.department || 'Unassigned'
    if (!grouped.has(dept)) grouped.set(dept, [])
    grouped.get(dept)!.push(u)
  })

  return (
    <div className="page-stack">
      <header className="portal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <p className="eyebrow">User Management</p>
          <h2>Staff Directory</h2>
          <p className="header-copy">
            {users.length} registered user{users.length !== 1 ? 's' : ''} across {departments.length} department{departments.length !== 1 ? 's' : ''}.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <a
            href="/api/admin/reports/training-records-csv"
            download
            className="button-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              textDecoration: 'none',
              background: '#0f6c4e',
            }}
          >
            📥 Download Training Records (CSV)
          </a>
          <Link href="/admin/bulk-invite" className="button-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}>
            📨 Bulk Staff Invite
          </Link>
          <Link href="/admin/invite-codes" className="button-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}>
            🔑 Invite Codes
          </Link>
        </div>
      </header>

      {/* Add User Form */}
      <section className="feature-panel">
        <div>
          <p className="panel-label">New User</p>
          <h3>Add Staff Member</h3>
        </div>
        <form action={createUserAction} className="form-stack">
          <div className="form-grid">
            <div className="field-stack">
              <span>Full Name</span>
              <input name="name" required placeholder="Enter full name" />
            </div>
            <div className="field-stack">
              <span>Email Address</span>
              <input name="email" type="email" required placeholder="name@nafdac.gov.ng" />
            </div>
          </div>
          <div className="form-grid">
            <div className="field-stack">
              <span>Role</span>
              <select name="role" required>
                <option value="LEARNER">Staff (Learner)</option>
                <option value="SUPERVISOR">Training Officer (Supervisor)</option>
                <option value="ADMIN">Administrator</option>
                <option value="AUDITOR">Auditor</option>
              </select>
            </div>
            <div className="field-stack">
              <span>Department</span>
              <input name="department" required placeholder="e.g. Regulatory Operations" list="departments" />
              <datalist id="departments">
                {departments.map((d) => <option key={d} value={d} />)}
              </datalist>
            </div>
          </div>
          <div className="field-stack">
            <span>Job Title (optional)</span>
            <input name="title" placeholder="e.g. Quality Systems Officer" />
          </div>
          <button type="submit" className="button-primary" style={{ width: 'fit-content' }}>
            Create User Account
          </button>
        </form>

        <CsvUploadClient />
      </section>

      {/* User List by Department */}
      {Array.from(grouped.entries()).map(([dept, deptUsers]) => (
        <section key={dept} className="feature-panel">
          <div>
            <p className="panel-label">🏛️ {formatDirectorateName(dept)}</p>
            <h3>{deptUsers.length} staff member{deptUsers.length !== 1 ? 's' : ''}</h3>
          </div>

          <div className="admin-list">
            {deptUsers.map((u) => (
              <article key={u.id} className="admin-list-item admin-form-item">
                <div style={{ display: 'grid', gap: '0.35rem', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <strong>{u.name}</strong>
                    <span className="role-badge" data-role={u.role}>
                      {u.role === 'LEARNER' ? 'Staff' : u.role === 'SUPERVISOR' ? 'Training Officer' : u.role}
                    </span>
                    {u.status === 'INACTIVE' && (
                      <span className="status-pill" data-tone="warning">Inactive</span>
                    )}
                  </div>
                  <p className="stage-meta">{u.email}</p>
                  {u.title && <p className="stage-meta">{u.title}</p>}
                </div>

                <UserAdminActions user={u} />
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
