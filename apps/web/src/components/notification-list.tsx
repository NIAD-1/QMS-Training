'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'

import { markAllNotificationsReadAction, markNotificationReadAction } from '@/modules/notifications/actions'
import type { InAppNotification } from '@/modules/notifications/types'

function formatNotificationDate(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function NotificationList({ notifications }: { notifications: InAppNotification[] }) {
  const [readIds, setReadIds] = useState(() => new Set(notifications.filter((item) => item.readAt).map((item) => item.id)))
  const [isPending, startTransition] = useTransition()

  function markRead(notificationId: string) {
    setReadIds((current) => new Set(current).add(notificationId))
    startTransition(async () => {
      await markNotificationReadAction(notificationId)
    })
  }

  function markAllRead() {
    setReadIds(new Set(notifications.map((item) => item.id)))
    startTransition(async () => {
      await markAllNotificationsReadAction()
    })
  }

  if (notifications.length === 0) {
    return (
      <p className="panel-copy">
        No notifications yet. Assignment notices, live training updates, attendance reminders, and recording alerts will appear here.
      </p>
    )
  }

  return (
    <div className="notification-stack">
      <div className="notification-toolbar">
        <span className="stage-meta">{notifications.length} notification{notifications.length !== 1 ? 's' : ''}</span>
        <button type="button" className="button-secondary" onClick={markAllRead} disabled={isPending}>
          Mark all read
        </button>
      </div>

      {notifications.map((notification) => {
        const isRead = readIds.has(notification.id)
        const content = (
          <article className={`notification-item${isRead ? ' is-read' : ''}`} data-tone={notification.tone}>
            <div>
              <div className="notification-head">
                <strong>{notification.title}</strong>
                {!isRead && <span className="status-pill" data-tone="info">New</span>}
              </div>
              <p>{notification.body}</p>
              <span className="stage-meta">{formatNotificationDate(notification.createdAt)}</span>
            </div>
            {!isRead && !notification.href && (
              <button type="button" className="button-secondary" onClick={(event) => {
                event.preventDefault()
                markRead(notification.id)
              }}>
                Mark read
              </button>
            )}
          </article>
        )

        if (notification.href) {
          return (
            <Link key={notification.id} href={notification.href} onClick={() => markRead(notification.id)}>
              {content}
            </Link>
          )
        }

        return <div key={notification.id}>{content}</div>
      })}
    </div>
  )
}
