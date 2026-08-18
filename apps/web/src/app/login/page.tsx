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
    <main style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100%',
      padding: '2rem 1rem',
      background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 50%, #f0fdf4 100%)',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', textAlign: 'center' }}>
        <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={72} height={72} priority />
        <h1 style={{ fontSize: '1rem', fontWeight: 700, color: '#047857', letterSpacing: '0.05em', textTransform: 'uppercase', margin: 0 }}>
          NAFDAC Quality Management System
        </h1>
      </div>
      <SignInCard />
    </main>
  )
}
