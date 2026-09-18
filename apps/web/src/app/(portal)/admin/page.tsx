import type { Route } from 'next'
import Link from 'next/link'

import { requireRole } from '@/modules/auth/authorization'
import { getAllCourses } from '@/modules/courses/repository'

export default async function AdminPage() {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  const courses = await getAllCourses()

  const published = courses.filter((c) => c.status === 'PUBLISHED').length
  const drafts = courses.filter((c) => c.status === 'DRAFT').length
  const archived = courses.filter((c) => c.status === 'ARCHIVED').length

  const adminSections = [
    {
      label: 'Course Management',
      title: 'Create, edit, and publish training courses',
      description: 'Manage the course catalog, add modules and lessons, configure Stream video links, and control course lifecycle.',
      href: '/admin/courses',
      stat: `${published} published, ${drafts} draft${drafts !== 1 ? 's' : ''}`,
      primary: true,
    },
  ]

  if (user.role === 'ADMIN') {
    adminSections.push(
      {
        label: 'User Management',
        title: 'Manage staff accounts and roles',
        description: 'Add new users, assign roles, update department assignments, and control platform access.',
        href: '/admin/users',
        stat: 'Staff directory',
        primary: false,
      },
      {
        label: 'Bulk Staff Invite',
        title: 'Enroll large numbers of staff via email',
        description: 'Paste staff emails or upload a file to create accounts, assign mandatory courses, and send invitation emails in one step.',
        href: '/admin/bulk-invite',
        stat: 'Mass enrollment',
        primary: true,
      },
      {
        label: 'Invite Codes',
        title: 'Generate shareable invite codes',
        description: 'Create multi-use or single-use invite codes with direct registration links for staff onboarding.',
        href: '/admin/invite-codes',
        stat: 'Access codes',
        primary: false,
      },
      {
        label: 'Reporting',
        title: 'Training metrics and compliance reports',
        description: 'View organization-wide training completion rates, department breakdowns, and engagement metrics.',
        href: '/reporting',
        stat: 'Performance data',
        primary: false,
      },
      {
        label: 'Assessment Evidence',
        title: 'View all staff test scores and quiz attempts',
        description: 'Access complete, unalterable evidence logs for pre-tests, module quizzes, and post-tests with scores and timestamps.',
        href: '/audit/assessments',
        stat: 'Score records',
        primary: false,
      },
    )
  }

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Administration</p>
          <h2>Platform Management</h2>
        </div>
        <p className="header-copy">
          Manage training courses, user accounts, assignments, and platform analytics.
        </p>
      </header>

      <section className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <article className="stat-card">
          <span className="stat-label">Published</span>
          <strong className="stat-value">{published}</strong>
          <p className="stat-detail">Active courses</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Drafts</span>
          <strong className="stat-value">{drafts}</strong>
          <p className="stat-detail">In preparation</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Archived</span>
          <strong className="stat-value">{archived}</strong>
          <p className="stat-detail">Retired courses</p>
        </article>
      </section>

      <section className="admin-grid">
        {adminSections.map((section) => (
          <article key={section.href} className="feature-panel">
            <div>
              <p className="panel-label">{section.label}</p>
              <h3>{section.title}</h3>
            </div>
            <p className="panel-copy">{section.description}</p>
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
              <Link href={section.href as Route} className={section.primary ? 'button-primary' : 'button-secondary'}>
                Open {section.label.toLowerCase()}
              </Link>
              <span className="stage-meta">{section.stat}</span>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
