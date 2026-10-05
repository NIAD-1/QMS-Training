import { NextResponse } from 'next/server'
import { submitAssessmentAction } from '@/modules/learning/actions'
import { requireUser } from '@/modules/auth/authorization'

export async function POST(req: Request) {
  // Enforce session authentication
  const user = await requireUser()

  try {
    const body = await req.json()
    const { courseId, assessmentId, answers } = body

    // Strict IDOR prevention: Any client-supplied userId is ignored.
    // Assessments are recorded and certified exclusively for the authenticated caller.

    if (!courseId || !assessmentId || !answers) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }

    const result = await submitAssessmentAction(courseId, assessmentId, answers)
    return NextResponse.json(result)
  } catch (err) {
    console.error('API /api/learning/submit-assessment error:', err)
    return NextResponse.json(
      { success: false, error: 'Internal server error while submitting assessment' },
      { status: 500 }
    )
  }
}
