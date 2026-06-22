'use client'

import { useState } from 'react'
import { VideoPlayer } from '@/components/video-player'

type Props = {
  courseId: string
  lessonId: string
  moduleId: string
  title: string
  description: string | null
  streamEmbedUrl: string | null
  streamVideoUrl: string | null
  durationMinutes: number | null
  currentStatus: string
}

export function CourseVideoClient(props: Props) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="button-secondary"
        style={{ minHeight: '2.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
      >
        Watch
      </button>

      {isOpen && (
        <VideoPlayer
          {...props}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}
