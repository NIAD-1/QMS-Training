'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { publishCourseAction, archiveCourseAction, deleteCourseAction } from '@/modules/admin/actions'

type Props = {
  courseId: string
  courseCode: string
  status: string
}

export function CourseAdminActions({ courseId, courseCode, status }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState('')

  async function handleAction(action: string) {
    setLoading(action)
    try {
      if (action === 'publish') {
        await publishCourseAction(courseId)
      } else if (action === 'archive') {
        await archiveCourseAction(courseId)
      } else if (action === 'delete') {
        if (!confirm(`Delete course ${courseCode}? This action cannot be undone.`)) {
          setLoading('')
          return
        }
        await deleteCourseAction(courseId)
      }
      router.refresh()
    } finally {
      setLoading('')
    }
  }

  return (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
      {status === 'DRAFT' && (
        <button
          type="button"
          onClick={() => handleAction('publish')}
          disabled={loading === 'publish'}
          className="premium-ghost-btn success"
        >
          {loading === 'publish' ? '...' : 'Publish'}
        </button>
      )}

      {status === 'PUBLISHED' && (
        <button
          type="button"
          onClick={() => handleAction('archive')}
          disabled={loading === 'archive'}
          className="premium-ghost-btn warning"
        >
          {loading === 'archive' ? '...' : 'Archive'}
        </button>
      )}

      {status !== 'PUBLISHED' && (
        <button
          type="button"
          onClick={() => handleAction('delete')}
          disabled={loading === 'delete'}
          className="premium-ghost-btn danger"
        >
          {loading === 'delete' ? '...' : 'Delete'}
        </button>
      )}
    </div>
  )
}
