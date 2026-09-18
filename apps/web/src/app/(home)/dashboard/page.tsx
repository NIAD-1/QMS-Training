import Link from 'next/link'
import Image from 'next/image'

import { requireUser } from '@/modules/auth/authorization'
import { getMandatoryTrainingForUser } from '@/modules/courses/repository'
import { getUnreadNotificationCount } from '@/modules/notifications/repository'
import type { UserRole } from '@/modules/users/types'

type HomeModule = {
  label: string
  description: string
  href: string
  icon: string
  roles: UserRole[]
}

const homeModules: HomeModule[] = [
  {
    label: 'Mandatory Training',
    description: 'Required compliance & SOP training',
    href: '/dashboard/mandatory',
    icon: 'graduation',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Course Catalogue',
    description: 'Browse all agency training modules',
    href: '/dashboard/catalogue',
    icon: 'catalogue',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    label: 'Learning Record',
    description: 'Track lesson milestones & completions',
    href: '/dashboard/progress',
    icon: 'record',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    label: 'Live Training',
    description: 'Microsoft Teams live workshops & webinars',
    href: '/dashboard/live',
    icon: 'live',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Notifications',
    description: 'Assignments, deadlines & alerts',
    href: '/notifications',
    icon: 'bell',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    label: 'Team Oversight',
    description: 'Monitor unit training & compliance',
    href: '/team',
    icon: 'team',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Course Studio',
    description: 'Author, edit & publish courses',
    href: '/admin/courses',
    icon: 'studio',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Staff Management',
    description: 'User accounts, roles & bulk invites',
    href: '/admin/users',
    icon: 'users',
    roles: ['ADMIN'],
  },
  {
    label: 'Compliance Reports',
    description: 'Agency-wide completion metrics',
    href: '/reporting',
    icon: 'analytics',
    roles: ['ADMIN', 'SUPERVISOR', 'AUDITOR'],
  },
  {
    label: 'Audit Trail',
    description: 'Regulatory audit verification logs',
    href: '/audit',
    icon: 'audit',
    roles: ['AUDITOR', 'ADMIN'],
  },
]

const iconPaths: Record<string, string> = {
  graduation:
    'M12 3L1 9l4 2.18v4L12 19l7-3.82v-4l2-1.09V17h2V9L12 3zm0 12.55L5 12.36v2.82L12 19l7-3.82v-2.82L12 15.55z',
  catalogue:
    'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z',
  record:
    'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2z',
  live: 'M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 14H3V5h18v14zM10 8v6l5-3-5-3z',
  bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  team: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  studio:
    'M22 9V7h-2V5c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-2h2v-2h-2v-2h2v-2h-2V9h2zm-4 10H4V5h14v14zM6 13h5v4H6zm6-6h4v3h-4zM6 7h5v5H6zm6 4h4v6h-4z',
  users:
    'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  analytics:
    'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z',
  audit:
    'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
}

function ModuleIcon({ icon }: { icon: string }) {
  const d = iconPaths[icon]
  if (!d) return null
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

export default async function DashboardPage() {
  const user = await requireUser()
  const [unreadNotifications, assignedTraining] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getMandatoryTrainingForUser(user.id),
  ])

  const visibleModules = homeModules.filter((module) => module.roles.includes(user.role))
  const inProgressCount = assignedTraining.filter((t) => t.progressPercent > 0 && t.progressPercent < 100).length
  const completedCount = assignedTraining.filter((t) => t.status === 'COMPLETED').length

  const roleLabel =
    user.role === 'ADMIN'
      ? 'Administrator'
      : user.role === 'SUPERVISOR'
      ? 'Training Officer (Supervisor)'
      : user.role === 'AUDITOR'
      ? 'Quality Auditor'
      : 'Staff Officer (Learner)'

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1.25rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* ── Executive Federal Agency Header Banner ─────────────────────────────── */}
      <section
        style={{
          background: 'linear-gradient(135deg, #004d2c 0%, #0f5132 50%, #0b2341 100%)',
          borderRadius: '16px',
          padding: '2rem 2.25rem',
          color: '#ffffff',
          marginBottom: '2rem',
          boxShadow: '0 8px 30px rgba(0, 77, 44, 0.15)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ backgroundColor: 'rgba(212, 175, 55, 0.2)', border: '1px solid #d4af37', color: '#fef08a', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Federal Republic of Nigeria
            </span>
            <span style={{ backgroundColor: 'rgba(255, 255, 255, 0.15)', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
              NAFDAC Quality Management System (QMS) Academy
            </span>
          </div>

          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.5rem', letterSpacing: '-0.02em', lineHeight: 1.25 }}>
            Welcome back, {user.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.88rem', color: '#e2e8f0' }}>
            <span style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)', padding: '0.2rem 0.6rem', borderRadius: '4px', fontWeight: 700 }}>
              {roleLabel}
            </span>
            <span>•</span>
            <span>{user.department || 'Regulatory Operations Directorate'}</span>
            {unreadNotifications > 0 && (
              <>
                <span>•</span>
                <Link
                  href="/notifications"
                  style={{ color: '#fef08a', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  🔔 {unreadNotifications} unread notification{unreadNotifications !== 1 ? 's' : ''}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Executive Compliance Stats Strip ──────────────────────────── */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem 1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Assigned Training</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>{assignedTraining.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#0f5132', fontWeight: 600 }}>Active curriculum courses</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem 1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>In Progress</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0284c7', margin: '0.25rem 0' }}>{inProgressCount}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Lessons underway</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem 1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Certifications</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f5132', margin: '0.25rem 0' }}>{completedCount}</div>
          <div style={{ fontSize: '0.8rem', color: '#0f5132', fontWeight: 600 }}>Courses completed</div>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem 1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Live Workshops</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#505ac9', margin: '0.25rem 0' }}>Teams</div>
          <div style={{ fontSize: '0.8rem', color: '#505ac9', fontWeight: 600 }}>
            <Link href="/dashboard/live" style={{ color: 'inherit', textDecoration: 'none' }}>View live schedule →</Link>
          </div>
        </div>
      </section>

      {/* ── Microsoft Teams Live Training Alert Card ────────────────── */}
      <section
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderLeft: '5px solid #505ac9',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: '#505ac9', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>
            🎙️
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, backgroundColor: '#505ac9', color: '#fff', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                MICROSOFT TEAMS LIVE
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                Upcoming Interactive QMS Webinar
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
              Regulatory Affairs SOP Training (RAC-101) interactive session with QMS committee trainers.
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/live"
          style={{
            padding: '0.65rem 1.25rem',
            borderRadius: '8px',
            backgroundColor: '#505ac9',
            color: '#ffffff',
            fontWeight: 800,
            fontSize: '0.88rem',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            whiteSpace: 'nowrap',
          }}
        >
          Join Live Session 🎥
        </Link>
      </section>

      {/* ── Assigned Training Section ────────────────── */}
      {assignedTraining.length > 0 && (
        <section style={{ marginBottom: '2.5rem' }} aria-label="Your assigned courses">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#0f5132"><path d="M12 3L1 9l4 2.18v4L12 19l7-3.82v-4l2-1.09V17h2V9L12 3zm0 12.55L5 12.36v2.82L12 19l7-3.82v-2.82L12 15.55z" /></svg>
              My Assigned Training ({assignedTraining.length})
            </h2>
            <Link href="/dashboard/mandatory" style={{ color: '#0f5132', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none' }}>
              View All Mandatory Courses →
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {assignedTraining.map((item) => (
              <Link
                key={item.id}
                href={`/courses/${encodeURIComponent(item.code)}`}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '1.5rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f5132', backgroundColor: '#eaf5ee', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                    {item.code}
                  </span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: item.status === 'COMPLETED' ? '#065f46' : '#0369a1', backgroundColor: item.status === 'COMPLETED' ? '#ecfdf5' : '#e0f2fe', padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                    {item.statusLabel}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>
                  {item.title}
                </h3>

                <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', gap: '0.5rem' }}>
                  <span>{item.moduleCount} modules</span>
                  <span>•</span>
                  <span>{item.lessonCount} lessons</span>
                  <span>•</span>
                  <span>{item.durationLabel}</span>
                </div>

                {/* Progress Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                    <span>Progress</span>
                    <span>{item.progressPercent}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${item.progressPercent}%`, height: '100%', backgroundColor: '#0f5132', borderRadius: '999px' }} />
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.7rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: item.status === 'COMPLETED' ? '#f0fdf4' : '#0f5132',
                    color: item.status === 'COMPLETED' ? '#0f5132' : '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    textAlign: 'center',
                    border: item.status === 'COMPLETED' ? '1px solid #86efac' : 'none',
                  }}
                >
                  {item.status === 'COMPLETED' ? 'Review Course 🎓' : item.progressPercent > 0 ? 'Resume Training →' : 'Start Course ▶'}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Module Grid (Clean, Corporate Executive Cards) ────────────────────────── */}
      <section style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
          🏛️ Portal Modules &amp; Operations
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
          {visibleModules.map((module) => (
            <Link
              key={module.label}
              href={module.href}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.25rem',
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '1rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                transition: 'border-color 0.15s, box-shadow 0.15s',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: '#eaf5ee',
                  color: '#0f5132',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ModuleIcon icon={module.icon} />
              </div>

              <div>
                <h4 style={{ margin: '0 0 0.2rem', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                  {module.label}
                </h4>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4 }}>
                  {module.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Quick Footer Links ─────────────────────── */}
      <footer
        style={{
          borderTop: '1px solid #e2e8f0',
          paddingTop: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.82rem',
          color: '#64748b',
        }}
      >
        <div>
          © 2026 National Agency for Food and Drug Administration and Control (NAFDAC). Quality Management System.
        </div>
        <div style={{ display: 'flex', gap: '1.25rem' }}>
          <Link href="/certificates" style={{ color: '#0f5132', fontWeight: 600, textDecoration: 'none' }}>Certificates</Link>
          <Link href="/help" style={{ color: '#0f5132', fontWeight: 600, textDecoration: 'none' }}>Help &amp; FAQ</Link>
          <Link href="/dashboard/live" style={{ color: '#505ac9', fontWeight: 700, textDecoration: 'none' }}>Teams Live Hub</Link>
        </div>
      </footer>
    </div>
  )
}
