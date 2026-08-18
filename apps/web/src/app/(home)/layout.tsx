import type { ReactNode } from 'react'

import { AppShell } from '@/components/app-shell'
import { SkipLink } from '@/components/skip-link'
import { requireUser } from '@/modules/auth/authorization'

export default async function HomeLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await requireUser()

  return (
    <>
      <SkipLink />
      <AppShell user={user}>
        {children}
      </AppShell>
    </>
  )
}
