'use server'

import { createSessionCookie, clearSessionCookie } from './session'

export async function loginAction(idToken: string) {
  await createSessionCookie(idToken)
  return { success: true }
}

export async function logoutAction() {
  await clearSessionCookie()
  return { success: true }
}
