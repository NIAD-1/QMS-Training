export type NotificationTone = 'INFO' | 'SUCCESS' | 'WARNING'

export type InAppNotification = {
  id: string
  userId: string
  title: string
  body: string
  href: string | null
  tone: NotificationTone
  readAt: string | null
  createdAt: string
  metadata: Record<string, unknown> | null
}
