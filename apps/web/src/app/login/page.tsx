import Image from 'next/image'
import { redirect } from 'next/navigation'

import { SignInCard } from '@/components/sign-in-card'
import { getCurrentUser } from '@/modules/auth/session'

export default async function LoginPage() {
  const user = await getCurrentUser()

  if (user) {
    redirect('/dashboard')
  }

  return (
    <main className="login-shell-simple">
      <div className="login-brand">
        <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={64} height={64} priority />
        <p className="eyebrow" style={{ marginBottom: 0 }}>NAFDAC Quality Management</p>
      </div>
      <SignInCard />
    </main>
  )
}
