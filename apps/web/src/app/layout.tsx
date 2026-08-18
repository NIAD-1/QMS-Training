import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import './globals.css'
import { SkipLink } from '@/components/skip-link'

export const metadata: Metadata = {
  title: 'Quality Management System Learning System',
  description:
    'Quality management learning system for staff training, Microsoft Stream lessons, live sessions, assessment, and certification.',
  icons: {
    icon: '/nafdac-logo.png',
    shortcut: '/nafdac-logo.png',
    apple: '/nafdac-logo.png',
  },
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {/* Accessibility: Skip link for keyboard navigation */}
        <SkipLink />
        
        {/* Main content wrapper with tabindex for skip link target */}
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  )
}
