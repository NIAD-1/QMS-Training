'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { PortalLink } from '@/lib/navigation'

export function PortalNav({ links }: { links: PortalLink[] }) {
  const pathname = usePathname()

  return (
    <nav className="portal-nav" aria-label="Portal navigation">
      {links.map((link) => {
        const isActive =
          pathname === link.href ||
          (link.href !== '/dashboard' && link.href !== '/admin' && pathname.startsWith(link.href + '/')) ||
          (link.href === '/admin' && pathname === '/admin/courses')

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`portal-nav-link${isActive ? ' is-active' : ''}`}
          >
            <span>{link.label}</span>
            <small>{link.description}</small>
          </Link>
        )
      })}
    </nav>
  )
}
