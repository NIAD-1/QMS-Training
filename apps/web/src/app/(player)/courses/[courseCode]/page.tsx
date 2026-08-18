import { notFound } from 'next/navigation'

import { CourseReaderClient } from './course-reader-client'
import { requireUser } from '@/modules/auth/authorization'
import { getCourseDetail } from '@/modules/courses/repository'

type Props = {
  params: Promise<{ courseCode: string }>
}

export default async function CoursePlayerPage({ params }: Props) {
  const { courseCode } = await params
  const user = await requireUser()
  const course = await getCourseDetail(courseCode, user.id)

  if (!course) {
    notFound()
  }

  return (
    <div className="course-player-wrapper">
      <CourseReaderClient 
        courseId={course.id}
        courseCode={course.code}
        courseTitle={course.title}
        courseDescription={course.description}
        courseCategory={course.category}
        courseObjectives={course.objectives || []}
        isMandatory={(course as any).isMandatory ?? false}
        defaultDeadlineDays={(course as any).defaultDeadlineDays ?? null}
        modules={course.modules} 
        progress={course.progress}
        currentPhase={course.currentPhase}
        preTest={course.preTest}
        postTest={course.postTest}
        certificate={course.certificate}
      />
    </div>
  )
}
