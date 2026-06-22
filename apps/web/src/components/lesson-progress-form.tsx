'use client'

import { useState } from 'react'

import { markLessonProgressAction } from '@/modules/learning/actions'

type Props = {
  courseId: string
  lessonId: string
  currentStatus: string
  durationMinutes: number | null
}

export function LessonProgressForm({ courseId, lessonId, currentStatus, durationMinutes }: Props) {
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)

  const isCompleted = status === 'COMPLETED'

  async function handleComplete() {
    setLoading(true)

    try {
      const result = await markLessonProgressAction(courseId, lessonId, 'COMPLETED', (durationMinutes ?? 0) * 60)
      if (result.success) {
        setStatus('COMPLETED')
      }
    } finally {
      setLoading(false)
    }
  }

  if (isCompleted) {
    return (
      <span className="status-pill" data-tone="success">
        Completed
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={handleComplete}
      disabled={loading}
      className="button-primary"
      style={{ fontSize: '0.85rem', minHeight: '2.4rem', padding: '0.5rem 1rem' }}
    >
      {loading ? 'Saving…' : 'Mark Complete'}
    </button>
  )
}
