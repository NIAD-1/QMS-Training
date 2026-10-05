import { NextResponse } from 'next/server'
import { markLessonProgressAction, updateWatchProgressAction } from '@/modules/learning/actions'
import { requireUser } from '@/modules/auth/authorization'

export async function POST(req: Request) {
  // Enforce session authentication
  const user = await requireUser()

  try {
    const body = await req.json()
    const { action, courseId, lessonId, status, watchSeconds } = body

    // Strict IDOR prevention: Any client-provided userId is explicitly discarded.
    // Progress records are keyed exclusively to the caller's verified session user.id.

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
  } catch (err) {
    console.error('API /api/learning/progress error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error while recording progress' },
      { status: 500 }
    )
  }
}
