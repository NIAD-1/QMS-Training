import { NotificationList } from '@/components/notification-list'
import { requireUser } from '@/modules/auth/authorization'
import { getNotificationsForUser, getUnreadNotificationCount } from '@/modules/notifications/repository'

export default async function NotificationsPage() {
  const user = await requireUser()
  const [notifications, unreadCount] = await Promise.all([
    getNotificationsForUser(user.id, 50),
    getUnreadNotificationCount(user.id),
  ])

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Notifications</p>
          <h2>Training updates</h2>
        </div>
        <p className="header-copy">
          {unreadCount > 0
            ? `${unreadCount} unread update${unreadCount !== 1 ? 's' : ''} need your attention.`
            : 'Assignments, live training links, attendance reminders, and recording alerts appear here.'}
        </p>
      </header>

      <section className="feature-panel">
        <NotificationList notifications={notifications} />
      </section>
    </div>
  )
}
