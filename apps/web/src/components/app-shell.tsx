import { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'

import { LogoutForm } from '@/components/logout-form'
import { Breadcrumbs } from '@/components/breadcrumbs'
import { RoleBadge } from '@/components/role-badge'
import { AnnouncementBanner } from '@/components/announcement-banner'
import { getUnreadNotificationCount } from '@/modules/notifications/repository'
import type { SessionUser } from '@/modules/users/types'

export async function AppShell({ user, children }: { user: SessionUser, children: ReactNode }) {
  const unreadNotifications = await getUnreadNotificationCount(user.id)

  return (
    <div className="portal-shell">
      <header className="portal-topbar" role="banner">
        <Link href="/dashboard" className="topbar-brand" style={{ textDecoration: 'none', color: 'inherit' }} aria-label="NAFDAC QMS Learning System - Home">
          <div className="brand-mark brand-mark-logo">
            <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={48} height={48} priority />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
            <h1 style={{ fontSize: '1rem', lineHeight: '1.2', margin: 0, fontWeight: 700, letterSpacing: '-0.01em', color: '#0f172a' }}>
              Quality Management System
            </h1>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Learning System
            </span>
          </div>
        </Link>

        <div className="topbar-utility" role="navigation" aria-label="User utilities">
          <Link 
            href="/notifications" 
            className="notification-toplink notification-toplink-icon" 
            aria-label={`${unreadNotifications} unread notifications`}
            tabIndex={0}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5S10.5 3.17 10.5 4v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2Z" />
            </svg>
            {unreadNotifications > 0 && (
              <strong aria-live="polite">{unreadNotifications}</strong>
            )}
          </Link>
          <div className="topbar-user" role="group" aria-label="User account">
            <Link
              href="/profile"
              className="topbar-user-copy"
              style={{ textDecoration: 'none', color: 'inherit' }}
              title="Click to view and edit your profile credentials"
            >
              <RoleBadge role={user.role} />
              <div>
                <strong>{user.name}</strong>
                <span>{user.department}</span>
              </div>
            </Link>
            <Link
              href="/profile"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                background: '#ecfdf5',
                color: '#047857',
                border: '1px solid #a7f3d0',
                fontSize: '0.8rem',
                fontWeight: 600,
                textDecoration: 'none',
              }}
              title="Edit your official Name, Email, and Directorate"
            >
              👤 Profile
            </Link>
            <LogoutForm />
          </div>
        </div>
      </header>

      <Breadcrumbs />

      <AnnouncementBanner />

      <main className="portal-main portal-main-full" id="main-content" role="main" tabIndex={-1}>
        {children}
      </main>
      
      <footer className="portal-footer" role="contentinfo">
        <p>&copy; {new Date().getFullYear()} NAFDAC QMS Academy. All rights reserved.</p>
        <nav aria-label="Footer navigation">
          <Link href="/help">Help & Support</Link>
          <Link href="/accessibility">Accessibility</Link>
          <Link href="/privacy">Privacy Policy</Link>
        </nav>
      </footer>
    </div>
  )
}
