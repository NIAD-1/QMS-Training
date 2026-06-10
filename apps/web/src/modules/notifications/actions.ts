'use server'

import { revalidatePath } from 'next/cache'

import { requireUser } from '@/modules/auth/authorization'

import { markAllNotificationsRead, markNotificationRead } from './repository'

export async function markNotificationReadAction(notificationId: string) {
  const user = await requireUser()
  await markNotificationRead(notificationId, user.id)

  revalidatePath('/dashboard')
  revalidatePath('/notifications')
}

export async function markAllNotificationsReadAction() {
  const user = await requireUser()
  await markAllNotificationsRead(user.id)

  revalidatePath('/dashboard')
  revalidatePath('/notifications')
}
