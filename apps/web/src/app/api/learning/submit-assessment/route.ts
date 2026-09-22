import { NextResponse } from 'next/server'
import { submitAssessmentAction } from '@/modules/learning/actions'
import { getCurrentUser } from '@/modules/auth/session'

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    const body = await req.json()
    const { courseId, assessmentId, answers } = body

    if (!courseId || !assessmentId || !answers) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }

    const result = await submitAssessmentAction(courseId, assessmentId, answers)
    return NextResponse.json(result)
  } catch (err: any) {
    console.error('API /api/learning/submit-assessment error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error while submitting assessment' },
      { status: 500 }
    )
  }
}
