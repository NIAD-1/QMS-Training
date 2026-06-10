'use client'

import { useRouter } from 'next/navigation'
import { logoutAction } from '@/modules/auth/actions'
import { auth } from '@/lib/firebase'
import { signOut } from 'firebase/auth'

export function LogoutForm() {
  const router = useRouter()

  async function handleLogout() {
    await signOut(auth)
    await logoutAction()
    router.push('/login')
    router.refresh()
  }

  return (
    <button type="button" onClick={handleLogout} className="logout-button">
      Sign out
    </button>
  )
}
