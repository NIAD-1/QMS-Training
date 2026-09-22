import { NextResponse } from 'next/server'
import { markLessonProgressAction, updateWatchProgressAction } from '@/modules/learning/actions'
import { getCurrentUser } from '@/modules/auth/session'

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    const body = await req.json()
    const { action, courseId, lessonId, status, watchSeconds } = body

    if (!courseId || !lessonId) {
      return NextResponse.json({ success: false, error: 'Missing courseId or lessonId' }, { status: 400 })
    }

    if (action === 'MARK_PROGRESS') {
      const result = await markLessonProgressAction(courseId, lessonId, status, watchSeconds)
      return NextResponse.json(result)
    } else {
      const result = await updateWatchProgressAction(lessonId, courseId, watchSeconds ?? 0)
      return NextResponse.json(result)
    }
  } catch (err: any) {
    console.error('API /api/learning/progress error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error while recording progress' },
      { status: 500 }
    )
  }
}
