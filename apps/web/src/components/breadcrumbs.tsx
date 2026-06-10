'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

export function Breadcrumbs() {
  const pathname = usePathname()

  // Do not show breadcrumbs on the home dashboard
  if (pathname === '/dashboard') {
    return null
  }

  const segments = pathname.split('/').filter((s) => s)

  // Example mappings for specific routes to make them look nicer
  const customNames: Record<string, string> = {
    'admin': 'Administration',
    'courses': 'Courses',
    'users': 'Users',
    'notifications': 'Notifications',
    'reporting': 'Reporting',
    'certificates': 'Certificates',
    'audit': 'Audit Trail',
    'team': 'Team',
    'catalogue': 'Catalogue',
    'mandatory': 'Mandatory Training',
    'progress': 'Learning Record',
    'verify': 'Verification',
  }

  return (
    <div style={{ padding: '1rem 2rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
      <Link href="/dashboard" style={{ color: '#64748b', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        Home
      </Link>
      
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1
        const href = '/' + segments.slice(0, index + 1).join('/')
        
        // If it's a dynamic ID (like courseCode or userId), don't try to map it from customNames
        // We'll just display it as is or try to format it
        const displayName = customNames[segment] || segment.split('-').map(capitalize).join(' ')

        // Hide "dashboard" intermediate segment since "Home" already points to it
        if (segment === 'dashboard') return null

        return (
          <div key={href} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: '#cbd5e1' }}>/</span>
            {isLast ? (
              <span style={{ color: '#0f172a', fontWeight: 600 }}>{displayName}</span>
            ) : (
              <Link href={href} style={{ color: '#64748b', textDecoration: 'none' }}>
                {displayName}
              </Link>
            )}
          </div>
        )
      })}
    </div>
  )
}
