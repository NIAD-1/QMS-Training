import Link from 'next/link'

import { requireUser } from '@/modules/auth/authorization'
import { getMandatoryTrainingForUser } from '@/modules/courses/repository'
import { getUnreadNotificationCount } from '@/modules/notifications/repository'
import type { UserRole } from '@/modules/users/types'

type HomeModule = {
  label: string
  href: string
  icon: string
  roles: UserRole[]
}

const homeModules: HomeModule[] = [
  {
    label: 'Mandatory Training',
    href: '/dashboard/mandatory',
    icon: 'graduation',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Browse Catalogue',
    href: '/dashboard/catalogue',
    icon: 'catalogue',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    label: 'Learning Record',
    href: '/dashboard/progress',
    icon: 'record',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    label: 'Live Training',
    href: '/dashboard/live',
    icon: 'live',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Notifications',
    href: '/notifications',
    icon: 'bell',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    label: 'Team Oversight',
    href: '/team',
    icon: 'team',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'Course Studio',
    href: '/admin/courses',
    icon: 'studio',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    label: 'User Management',
    href: '/admin/users',
    icon: 'users',
    roles: ['ADMIN'],
  },
  {
    label: 'Reporting',
    href: '/reporting',
    icon: 'analytics',
    roles: ['ADMIN', 'SUPERVISOR', 'AUDITOR'],
  },
  {
    label: 'Audit Trail',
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
      className="home-icon-svg"
      width="48"
      height="48"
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
  const firstName = user.name.split(' ')[0]

  return (
    <div className="home-page-simple">
      {/* ── Top Notice Bar ────────────────────────── */}
      <div style={{
        backgroundColor: '#fef9e7',
        borderBottom: '1px solid #faeec7',
        color: '#713f12',
        padding: '0.45rem 1.5rem',
        fontSize: '0.8rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span>
            NAFDAC Quality Management System (QMS) Academy • Ensuring public health safety through continuous quality excellence.
          </span>
        </div>
      </div>

      {/* ── Hero Banner ─────────────────────────────── */}
      <section className="home-banner" aria-label="Welcome banner" role="banner">
        <div className="home-banner-art" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="home-banner-copy">
          <p className="home-banner-eyebrow">Federal Republic of Nigeria • NAFDAC QMS Academy</p>
          <h2>
            LEARN<span className="home-banner-highlight">&nbsp;MORE,</span>
          </h2>
          <h2>Deliver Excellence</h2>
          <p className="home-banner-tagline">
            When you learn, the nation benefits.
          </p>
        </div>
      </section>

      {/* ── Greeting Strip ──────────────────────────── */}
      <section className="home-greeting-strip" aria-label="Personalized greeting">
        <span>Hello {firstName}, what sparks your curiosity today?</span>
        {unreadNotifications > 0 && (
          <Link 
            href="/notifications" 
            className="home-greeting-badge"
            aria-label={`${unreadNotifications} new notifications`}
          >
            {unreadNotifications} new
          </Link>
        )}
      </section>

      {/* ── Module Icon Grid ────────────────────────── */}
      <section className="home-icon-grid" aria-label="Available modules" role="navigation">
        {visibleModules.map((module) => (
          <Link 
            key={module.label} 
            href={module.href} 
            className="home-icon-tile"
            aria-label={`Go to ${module.label}`}
            tabIndex={0}
          >
            <span className="home-icon-circle" aria-hidden="true">
              <ModuleIcon icon={module.icon} />
            </span>
            <span className="home-icon-label">{module.label}</span>
          </Link>
        ))}
      </section>

      {/* ── Assigned Training Section ────────────────── */}
      {assignedTraining.length > 0 && (
        <section className="home-assigned-section" aria-label="Your assigned courses">
          <div className="home-assigned-header">
            <span className="home-assigned-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3L1 9l4 2.18v4L12 19l7-3.82v-4l2-1.09V17h2V9L12 3zm0 12.55L5 12.36v2.82L12 19l7-3.82v-2.82L12 15.55z" /></svg>
              My Assigned Training ({assignedTraining.length})
            </span>
            <Link href="/dashboard/mandatory" className="home-assigned-viewall">
              View All Mandatory Courses →
            </Link>
          </div>
          <div className="home-assigned-grid">
            {assignedTraining.map((item) => (
              <Link key={item.id} href={`/courses/${encodeURIComponent(item.code)}`} className="home-assigned-card">
                <div className="home-assigned-card-top">
                  <span className="home-assigned-code">{item.code}</span>
                  <span className="status-pill" data-tone={item.statusTone}>{item.statusLabel}</span>
                </div>
                <h3 className="home-assigned-card-title">{item.title}</h3>
                <div className="home-assigned-card-meta">
                  <span>{item.moduleCount} modules</span>
                  <span>•</span>
                  <span>{item.lessonCount} lessons</span>
                  <span>•</span>
                  <span>{item.durationLabel}</span>
                </div>
                <div className="home-assigned-progress-row">
                  <div className="home-assigned-meter">
                    <div className="home-assigned-fill" style={{ width: `${item.progressPercent}%` }} />
                  </div>
                  <span className="home-assigned-percent">{item.progressPercent}%</span>
                </div>
                <div className="home-assigned-cta">
                  {item.status === 'COMPLETED' ? 'Review Course' : item.progressPercent > 0 ? 'Resume Course' : 'Start Course'}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Quick-access footer ─────────────────────── */}
      <footer className="home-quick-footer" role="contentinfo" aria-label="Quick links">
        <Link href="/certificates" className="home-footer-link" aria-label="View your certificates">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" /></svg>
          <span>Certificates</span>
        </Link>
        <Link href="/help" className="home-footer-link" aria-label="Help and Frequently Asked Questions">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z" /></svg>
          <span>Help &amp; FAQ</span>
        </Link>
        <Link href="/courses" className="home-footer-link" aria-label="Browse all available courses">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z" /></svg>
          <span>All Courses</span>
        </Link>
        <Link href="/dashboard/live" className="home-footer-link" aria-label="Microsoft Teams Live Training">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.5 4h-15A2.5 2.5 0 002 6.5v11A2.5 2.5 0 004.5 20h15a2.5 2.5 0 002.5-2.5v-11A2.5 2.5 0 0019.5 4zm-9 11.5l-5-3.5 5-3.5v7zm9 0l-5-3.5 5-3.5v7z"/></svg>
          <span>Teams Live Hub</span>
        </Link>
      </footer>
    </div>
  )
}
