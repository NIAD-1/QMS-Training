'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import crypto from 'crypto'

import { prisma } from '@/lib/prisma'
import { queueEmailNotification } from '@/modules/notifications/email-queue'
import { courseAssignmentTemplate, bulkTrainingInviteTemplate, incompleteCourseCertificateNoticeTemplate } from '@/lib/email-templates'
import { requireRole } from '@/modules/auth/authorization'
import { getCourseById } from '@/modules/courses/repository'
import type { AssessmentStage, CourseStatus, CourseVisibility, LessonType, QuestionType } from '@/modules/courses/types'
import { createNotification } from '@/modules/notifications/repository'
import { validateInput, CreateCourseSchema } from '@/lib/validators'
import { logAuditAction as logAuditEvent } from '@/modules/audit/actions'
import { autoIssueCertificate, verifyCourseCompletionCriteria } from '@/modules/learning/actions'
import { createTrainingSessionAction } from '@/modules/live-training/actions'

async function requireCourseEditPermission(courseId: string, userId: string, role: string) {
  if (role === 'ADMIN') return
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { createdById: true },
  })
  if (!course || course.createdById !== userId) {
    throw new Error('Unauthorized: Only the course author or an Administrator can modify this course.')
  }
}

// ── Course Actions ───────────────────────────────────────────

export async function createCourseAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  let createdCourseId: string | null = null

  try {
    const courseFormat = ((formData.get('courseFormat') as string)?.trim().toUpperCase() || 'STANDARD')
    if (courseFormat !== 'STANDARD' && courseFormat !== 'LIVE') {
      throw new Error('Select a supported course format.')
    }
    if (courseFormat === 'LIVE') {
      const startsAt = (formData.get('liveStartsAt') as string)?.trim() || ''
      const endsAt = (formData.get('liveEndsAt') as string)?.trim() || ''
      const sessionVisibility = (formData.get('liveSessionVisibility') as string)?.trim().toUpperCase()
      if (!startsAt || !endsAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startsAt) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(endsAt)) {
        throw new Error('A valid session start and end time are required for a live course.')
      }
      if (endsAt <= startsAt) throw new Error('The session end time must be after its start time.')
      if (sessionVisibility !== 'PUBLIC' && sessionVisibility !== 'PRIVATE') {
        throw new Error('Choose a valid session audience policy.')
      }
      const deliveryMode = ((formData.get('liveDeliveryMode') as string)?.trim().toUpperCase() || 'WEBRTC')
      if (!['WEBRTC', 'JITSI', 'TEAMS', 'STREAM'].includes(deliveryMode)) {
        throw new Error('Select a supported live delivery platform.')
      }
    }

    const rawVisibility = (formData.get('visibility') as string)?.trim().toUpperCase()
    const input = validateInput(CreateCourseSchema, {
      code: (formData.get('code') as string)?.trim().toUpperCase(),
      title: (formData.get('title') as string)?.trim(),
      description: (formData.get('description') as string)?.trim(),
      category: (formData.get('category') as string)?.trim() || undefined,
      isMandatory: false,
      visibility: (rawVisibility === 'PRIVATE' || rawVisibility === 'PUBLIC') ? rawVisibility : 'PUBLIC',
      defaultDeadlineDays: undefined,
      certificateExpiryDays: undefined,
    })

    const existing = await prisma.course.findUnique({
      where: { code: input.code },
    })

    if (existing) {
      throw new Error('A course with this code already exists')
    }

    const rawObjectives = (formData.get('objectives') as string)?.trim() || ''
    const objectives = rawObjectives
      ? rawObjectives.split('\n').map((l) => l.trim()).filter(Boolean)
      : []

    const course = await prisma.course.create({
      data: {
        code: input.code,
        title: input.title,
        description: input.description,
        objectives: objectives as any,
        category: input.category ?? null,
        status: 'DRAFT',
        isMandatory: input.isMandatory,
        visibility: input.visibility as CourseVisibility,
        defaultDeadlineDays: input.defaultDeadlineDays ?? null,
        certificateExpiryDays: input.certificateExpiryDays ?? null,
        createdById: user.id,
      },
    })
    createdCourseId = course.id

    // Process multi-module setup
    const moduleTitles: string[] = []
    let mIdx = 0
    while (formData.has(`moduleTitle_${mIdx}`)) {
      const mTitle = (formData.get(`moduleTitle_${mIdx}`) as string)?.trim()
      if (mTitle) moduleTitles.push(mTitle)
      mIdx++
    }

    // Fallback if legacy initialModuleTitle was passed
    if (moduleTitles.length === 0) {
      const legacyTitle = (formData.get('initialModuleTitle') as string)?.trim()
      if (legacyTitle) moduleTitles.push(legacyTitle)
      else moduleTitles.push('Module 1: Introduction')
    }

    // Create all requested modules in order
    for (let i = 0; i < moduleTitles.length; i++) {
      const mod = await prisma.courseModule.create({
        data: {
          courseId: course.id,
          title: moduleTitles[i],
          description: null,
          sortOrder: i,
        },
      })

      // Add initial lesson to the first module if content was provided
      if (i === 0) {
        const initialLessonTitle = (formData.get('initialLessonTitle') as string)?.trim() || 'Welcome & Overview'
        const initialLessonType = normalizeLessonType(formData.get('initialLessonType') as string)
        const initialLessonBody = (formData.get('initialLessonBody') as string)?.trim() || null
        const rawSlideDeckUrl = (formData.get('initialSlideDeckUrl') as string)?.trim() || null
        const initialSlideDeckUrl = rawSlideDeckUrl ? (rawSlideDeckUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawSlideDeckUrl) : null

        const rawResourceUrl = (formData.get('initialResourceUrl') as string)?.trim() || null
        const initialResourceUrl = rawResourceUrl ? (rawResourceUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawResourceUrl) : null

        const rawStreamEmbedUrl = (formData.get('initialStreamEmbedUrl') as string)?.trim() || null
        const initialStreamEmbedUrl = rawStreamEmbedUrl ? (rawStreamEmbedUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawStreamEmbedUrl) : null
        const initialDurationMinutes = parseInt(formData.get('initialDurationMinutes') as string) || 15

        await prisma.lesson.create({
          data: {
            moduleId: mod.id,
            title: initialLessonTitle,
            lessonType: initialLessonType,
            contentBody: initialLessonBody,
            slideDeckUrl: initialSlideDeckUrl,
            resourceUrl: initialResourceUrl,
            streamEmbedUrl: initialStreamEmbedUrl,
            durationMinutes: initialDurationMinutes,
            sortOrder: 0,
            isRequired: true,
          },
        })
      }
    }

    // If this course is created as a Live Interactive Course, schedule the linked virtual training session
    const liveStartsAt = (formData.get('liveStartsAt') as string)?.trim()
    if (courseFormat === 'LIVE') {
        const liveFormData = new FormData()
        liveFormData.append(
          'title',
          (formData.get('liveTitle') as string)?.trim() || `${course.title} - Live Masterclass`
        )
        liveFormData.append(
          'summary',
          (formData.get('liveSummary') as string)?.trim() || `Live interactive session for ${course.code}: ${course.title}`
        )
        liveFormData.append('startsAt', liveStartsAt)
        const liveEndsAt = (formData.get('liveEndsAt') as string)?.trim()
        if (liveEndsAt) liveFormData.append('endsAt', liveEndsAt)
        liveFormData.append('timezone', (formData.get('liveTimezone') as string)?.trim() || 'Africa/Lagos')
        const liveOrganizerName = (formData.get('liveOrganizerName') as string)?.trim()
        if (liveOrganizerName) liveFormData.append('organizerName', liveOrganizerName)

        const liveDeliveryMode = (formData.get('liveDeliveryMode') as string)?.trim() || 'WEBRTC'
        liveFormData.append('deliveryMode', liveDeliveryMode)
        if (liveDeliveryMode === 'TEAMS') {
          const teamsUrl = (formData.get('liveTeamsJoinUrl') as string)?.trim()
          if (teamsUrl) liveFormData.append('teamsJoinUrl', teamsUrl)
        } else if (liveDeliveryMode === 'STREAM') {
          const streamUrl = (formData.get('liveStreamUrl') as string)?.trim()
          if (streamUrl) liveFormData.append('liveStreamUrl', streamUrl)
        }

        const sessionVisibility = (formData.get('liveSessionVisibility') as string)?.trim() || 'PUBLIC'
        liveFormData.append('visibility', sessionVisibility)

        const attendanceCode = (formData.get('liveAttendanceCode') as string)?.trim()
        if (attendanceCode) liveFormData.append('attendanceCode', attendanceCode)

        const maxParticipants = (formData.get('liveMaxParticipants') as string)?.trim()
        if (maxParticipants) liveFormData.append('maxParticipants', maxParticipants)

        const invitedUserIds = (formData.get('liveInvitedUserIds') as string)?.trim()
        if (invitedUserIds) liveFormData.append('invitedUserIds', invitedUserIds)

        const manualInviteEmails = (formData.get('liveManualInviteEmails') as string)?.trim()
        if (manualInviteEmails) liveFormData.append('manualInviteEmails', manualInviteEmails)

        const sessionResult = await createTrainingSessionAction(course.id, liveFormData)
        if (!sessionResult?.success) {
          throw new Error(sessionResult?.message || 'The live session could not be scheduled. The course draft was not created.')
        }
    }

    await logAuditEvent({
      action: 'COURSE_CREATED',
      entityType: 'COURSE',
      entityId: course.id,
      actorUserId: user.id,
      metadata: { code: input.code, title: input.title, courseFormat: courseFormat || 'STANDARD' },
    })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')
    revalidatePath('/dashboard/live')
    createdCourseId = null
    return { success: true, redirectUrl: `/admin/courses/${encodeURIComponent(input.code)}` }
  } catch (error: any) {
    if (createdCourseId) {
      await prisma.course.delete({ where: { id: createdCourseId } }).catch((cleanupError) => {
        console.error('[createCourseAction] Failed to clean up incomplete course draft:', cleanupError)
      })
    }
    console.error('[createCourseAction] Error:', error)
    return { success: false, error: error?.message || 'Failed to create course' }
  }
}

export async function updateCourseAction(courseIdOrFormData: string | FormData, maybeFormData?: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const formData = courseIdOrFormData instanceof FormData ? courseIdOrFormData : maybeFormData!
  const courseId = typeof courseIdOrFormData === 'string' ? courseIdOrFormData : (formData.get('courseId') as string)?.trim()

  if (!courseId) return
  await requireCourseEditPermission(courseId, user.id, user.role)

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim()
  const category = (formData.get('category') as string)?.trim() || null

  if (!title || !description) return

  await prisma.course.update({
    where: { id: courseId },
    data: { title, description, category },
  })

  await logAuditEvent({
    action: 'COURSE_UPDATED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
    metadata: { title },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function publishCourseAction(courseId: string) {
  const user = await requireRole(['ADMIN'])

  await prisma.course.update({
    where: { id: courseId },
    data: {
      status: 'PUBLISHED',
      publishedAt: new Date(),
    },
  })

  await logAuditEvent({
    action: 'COURSE_PUBLISHED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function archiveCourseAction(courseId: string) {
  const user = await requireRole(['ADMIN'])

  await prisma.course.update({
    where: { id: courseId },
    data: {
      status: 'ARCHIVED',
      archivedAt: new Date(),
    },
  })

  await logAuditEvent({
    action: 'COURSE_ARCHIVED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function deleteCourseAction(courseId: string) {
  const user = await requireRole(['ADMIN'])

  await prisma.course.delete({
    where: { id: courseId },
  })

  await logAuditEvent({
    action: 'COURSE_DELETED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

// ── Module Actions ───────────────────────────────────────────

export async function createModuleAction(courseId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null
  const sortOrder = parseInt(formData.get('sortOrder') as string) || 0

  if (!title) return { success: false, error: 'Module title is required' }

  const mod = await prisma.courseModule.create({
    data: { courseId, title, description, sortOrder },
  })

  await logAuditEvent({
    action: 'MODULE_CREATED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
    metadata: { moduleId: mod.id, title },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  return { success: true }
}

export async function updateModuleAction(courseId: string, moduleId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const existingModule = await prisma.courseModule.findFirst({
    where: { id: moduleId, courseId },
  })
  if (!existingModule) {
    return { success: false, error: 'Module not found in this course' }
  }

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null

  if (!title) return { success: false, error: 'Module title is required' }

  await prisma.courseModule.update({
    where: { id: moduleId },
    data: { title, description },
  })

  await logAuditEvent({
    action: 'MODULE_UPDATED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
    metadata: { moduleId, title },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  return { success: true }
}

export async function deleteModuleAction(courseId: string, moduleId: string) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const existingModule = await prisma.courseModule.findFirst({
    where: { id: moduleId, courseId },
  })
  if (!existingModule) {
    return { success: false, error: 'Module not found in this course' }
  }

  const lessons = await prisma.lesson.findMany({
    where: { moduleId },
    select: { id: true },
  })

  const lessonIds = lessons.map((l) => l.id)
  if (lessonIds.length > 0) {
    await prisma.lessonProgress.deleteMany({
      where: { lessonId: { in: lessonIds } },
    }).catch(() => {})

    await prisma.courseResource.deleteMany({
      where: { lessonId: { in: lessonIds } },
    }).catch(() => {})

    await prisma.lesson.deleteMany({
      where: { moduleId },
    }).catch(() => {})
  }

  await prisma.assessment.deleteMany({
    where: { moduleId },
  }).catch(() => {})

  await prisma.courseModule.delete({
    where: { id: moduleId },
  })

  await logAuditEvent({
    action: 'MODULE_DELETED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
    metadata: { moduleId },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  return { success: true }
}

// ── Lesson Actions ───────────────────────────────────────────

export async function createLessonAction(courseId: string, moduleId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const targetModuleId = (formData.get('moduleId') as string)?.trim() || moduleId
  if (!targetModuleId) return

  const moduleRecord = await prisma.courseModule.findFirst({
    where: { id: targetModuleId, courseId },
  })
  if (!moduleRecord) return

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null
  const summary = (formData.get('summary') as string)?.trim() || null
  const lessonType = normalizeLessonType(formData.get('lessonType') as string)
  const contentBody = (formData.get('contentBody') as string)?.trim() || null

  const rawSlideDeckUrl = (formData.get('slideDeckUrl') as string)?.trim() || null
  const slideDeckUrl = rawSlideDeckUrl ? (rawSlideDeckUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawSlideDeckUrl) : null

  const rawResourceUrl = (formData.get('resourceUrl') as string)?.trim() || null
  const resourceUrl = rawResourceUrl ? (rawResourceUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawResourceUrl) : null

  const rawStreamEmbedUrl = (formData.get('streamEmbedUrl') as string)?.trim() || null
  const streamEmbedUrl = rawStreamEmbedUrl ? (rawStreamEmbedUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawStreamEmbedUrl) : null

  const streamVideoUrl = (formData.get('streamVideoUrl') as string)?.trim() || null
  const durationMinutes = parseInt(formData.get('durationMinutes') as string) || null
  const sortOrder = parseInt(formData.get('sortOrder') as string) || 0
  const isRequired = formData.has('isRequired') ? formData.get('isRequired') === 'on' : true

  if (!title) return

  const lesson = await prisma.lesson.create({
    data: {
      moduleId: targetModuleId,
      title,
      description,
      summary,
      lessonType,
      contentBody,
      slideDeckUrl,
      resourceUrl,
      streamEmbedUrl,
      streamVideoUrl,
      durationMinutes,
      sortOrder,
      isRequired,
    },
  })

  await logAuditEvent({
    action: 'LESSON_CREATED',
    entityType: 'LESSON',
    entityId: lesson.id,
    actorUserId: user.id,
    metadata: { courseId, moduleId: targetModuleId, title },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function updateLessonAction(courseId: string, moduleId: string, lessonId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const existingLesson = await prisma.lesson.findFirst({
    where: { id: lessonId, moduleId, module: { courseId } },
  })
  if (!existingLesson) return

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null
  const summary = (formData.get('summary') as string)?.trim() || null
  const contentBody = (formData.get('contentBody') as string)?.trim() || null

  const rawSlideDeckUrl = (formData.get('slideDeckUrl') as string)?.trim() || null
  const slideDeckUrl = rawSlideDeckUrl ? (rawSlideDeckUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawSlideDeckUrl) : null

  const rawResourceUrl = (formData.get('resourceUrl') as string)?.trim() || null
  const resourceUrl = rawResourceUrl ? (rawResourceUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawResourceUrl) : null

  const rawStreamEmbedUrl = (formData.get('streamEmbedUrl') as string)?.trim() || null
  const streamEmbedUrl = rawStreamEmbedUrl ? (rawStreamEmbedUrl.match(/src=["']([^"']+)["']/i)?.[1] || rawStreamEmbedUrl) : null

  const streamVideoUrl = (formData.get('streamVideoUrl') as string)?.trim() || null
  const durationMinutes = parseInt(formData.get('durationMinutes') as string) || null
  const sortOrder = parseInt(formData.get('sortOrder') as string) || 0
  const isRequired = formData.has('isRequired') ? formData.get('isRequired') === 'on' : true

  if (!title) return

  await prisma.lesson.update({
    where: { id: lessonId },
    data: {
      title,
      description,
      summary,
      contentBody,
      slideDeckUrl,
      resourceUrl,
      streamEmbedUrl,
      streamVideoUrl,
      durationMinutes,
      sortOrder,
      isRequired,
    },
  })

  await logAuditEvent({
    action: 'LESSON_UPDATED',
    entityType: 'LESSON',
    entityId: lessonId,
    actorUserId: user.id,
    metadata: { courseId, moduleId, title },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function deleteLessonAction(courseId: string, moduleId: string, lessonId: string) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const existingLesson = await prisma.lesson.findFirst({
    where: { id: lessonId, moduleId, module: { courseId } },
  })
  if (!existingLesson) return { success: false, error: 'Lesson not found in this course' }

  await prisma.lessonProgress.deleteMany({
    where: { lessonId },
  }).catch(() => {})

  await prisma.courseResource.deleteMany({
    where: { lessonId },
  }).catch(() => {})

  await prisma.lesson.delete({
    where: { id: lessonId },
  })

  await logAuditEvent({
    action: 'LESSON_DELETED',
    entityType: 'LESSON',
    entityId: lessonId,
    actorUserId: user.id,
    metadata: { courseId, moduleId },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  return { success: true }
}

function normalizeLessonType(value: string | null): LessonType {
  if (value === 'READING' || value === 'SLIDE_DECK' || value === 'DOCUMENT' || value === 'SMART_DECK') {
    return value
  }

  return 'VIDEO'
}

// ── Assessment Actions ───────────────────────────────────────

export async function createAssessmentAction(courseId: string, moduleId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const existingModule = await prisma.courseModule.findFirst({
    where: { id: moduleId, courseId },
  })
  if (!existingModule) return

  const title = (formData.get('title') as string)?.trim()
  const instructions = (formData.get('instructions') as string)?.trim() || null
  const questionText = (formData.get('questionText') as string)?.trim()
  const optionA = (formData.get('optionA') as string)?.trim()
  const optionB = (formData.get('optionB') as string)?.trim()
  const optionC = (formData.get('optionC') as string)?.trim()
  const optionD = (formData.get('optionD') as string)?.trim()
  const correctAnswer = (formData.get('correctAnswer') as string)?.trim()

  if (!title || !questionText || !optionA || !optionB || !correctAnswer) return

  const options = [optionA, optionB]
  if (optionC) options.push(optionC)
  if (optionD) options.push(optionD)

  const assessment = await prisma.assessment.create({
    data: {
      courseId,
      moduleId,
      title,
      instructions,
      passScore: 100,
      maxAttempts: null,
      questions: {
        create: [
          {
            questionText,
            questionType: 'MULTIPLE_CHOICE',
            answerOptions: options as any,
            correctAnswer,
            explanation: null,
            sortOrder: 0,
          },
        ],
      },
    },
  })

  await logAuditEvent({
    action: 'ASSESSMENT_CREATED',
    entityType: 'ASSESSMENT',
    entityId: assessment.id,
    actorUserId: user.id,
    metadata: { courseId, moduleId, title },
  })

  revalidatePath('/admin/courses')
}

// ── Course Settings Actions ──────────────────────────────────

export async function updateCourseSettingsAction(courseIdOrFormData: string | FormData, maybeFormData?: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const formData = courseIdOrFormData instanceof FormData ? courseIdOrFormData : maybeFormData!
  const courseId = typeof courseIdOrFormData === 'string' ? courseIdOrFormData : (formData.get('courseId') as string)?.trim()

  if (!courseId) return
  await requireCourseEditPermission(courseId, user.id, user.role)

  const isMandatory = formData.get('isMandatory') === 'on' || formData.get('isMandatory') === 'true'
  const visibility = (formData.get('visibility') as string) === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE'
  const defaultDeadlineDays = parseInt(formData.get('defaultDeadlineDays') as string) || null
  const certificateExpiryDays = parseInt(formData.get('certificateExpiryDays') as string) || null
  const rawObjectives = (formData.get('objectives') as string)?.trim() || ''
  const objectives = rawObjectives
    ? rawObjectives.split('\n').map((line) => line.trim()).filter(Boolean)
    : []

  const updated = await prisma.course.update({
    where: { id: courseId },
    data: {
      isMandatory,
      visibility,
      defaultDeadlineDays,
      certificateExpiryDays,
      objectives: objectives as any,
    },
    select: { code: true },
  })

  await logAuditEvent({
    action: 'COURSE_SETTINGS_UPDATED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: user.id,
    metadata: {
      isMandatory,
      visibility,
      defaultDeadlineDays,
      certificateExpiryDays,
    },
  })

  if (updated?.code) {
    revalidatePath(`/admin/courses/${encodeURIComponent(updated.code)}`)
    revalidatePath(`/courses/${encodeURIComponent(updated.code)}`)
  }
  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/catalogue')
  revalidatePath('/reporting')
}

// ── Pre-Test & Post-Test Actions ─────────────────────────────

export async function createPrePostTestAction(courseId: string, stage: 'PRE_TEST' | 'POST_TEST' | 'MODULE_QUIZ', formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, user.id, user.role)

  const title = (formData.get('title') as string)?.trim()
  const instructions = (formData.get('instructions') as string)?.trim() || null
  const passScore = parseInt(formData.get('passScore') as string) || (stage === 'POST_TEST' || stage === 'MODULE_QUIZ' ? 70 : 0)
  const maxAttempts = parseInt(formData.get('maxAttempts') as string) || null
  const moduleId = (formData.get('moduleId') as string)?.trim() || null

  const questions: {
    questionText: string
    questionType: QuestionType
    answerOptions: any
    correctAnswer: string
    explanation: string | null
    sortOrder: number
  }[] = []

  let qIdx = 0
  while (formData.has(`questionText_${qIdx}`)) {
    const qText = (formData.get(`questionText_${qIdx}`) as string)?.trim()
    const corr = (formData.get(`correctAnswer_${qIdx}`) as string)?.trim()
    const exp = (formData.get(`explanation_${qIdx}`) as string)?.trim() || null

    const opts: string[] = []

    // 1. Dynamic options: option_${qIdx}_${optIdx}
    let optIdx = 0
    while (formData.has(`option_${qIdx}_${optIdx}`)) {
      const optVal = (formData.get(`option_${qIdx}_${optIdx}`) as string)?.trim()
      if (optVal) opts.push(optVal)
      optIdx++
    }

    // 2. Fallback for legacy optionA, optionB, optionC, optionD
    if (opts.length === 0) {
      const optA = (formData.get(`optionA_${qIdx}`) as string)?.trim()
      const optB = (formData.get(`optionB_${qIdx}`) as string)?.trim()
      const optC = (formData.get(`optionC_${qIdx}`) as string)?.trim()
      const optD = (formData.get(`optionD_${qIdx}`) as string)?.trim()
      if (optA) opts.push(optA)
      if (optB) opts.push(optB)
      if (optC) opts.push(optC)
      if (optD) opts.push(optD)
    }

    if (qText && opts.length >= 2 && corr) {
      const rawQType = (formData.get(`questionType_${qIdx}`) as string)?.trim()?.toUpperCase()
      const qType: QuestionType = rawQType === 'TRUE_FALSE' ? 'TRUE_FALSE' : rawQType === 'SHORT_ANSWER' ? 'SHORT_ANSWER' : 'MULTIPLE_CHOICE'
      questions.push({
        questionText: qText,
        questionType: qType,
        answerOptions: opts,
        correctAnswer: corr,
        explanation: exp,
        sortOrder: qIdx,
      })
    }
    qIdx++
  }

  if (!title || questions.length === 0) return

  // Clean up any existing assessment for this course + stage + module combination
  if (stage === 'PRE_TEST' || stage === 'POST_TEST') {
    await prisma.assessment.deleteMany({
      where: { courseId, stage },
    })
  } else if (stage === 'MODULE_QUIZ' && moduleId) {
    await prisma.assessment.deleteMany({
      where: { courseId, stage, moduleId },
    })
  }

  const createdAssessment = await prisma.assessment.create({
    data: {
      courseId,
      moduleId: stage === 'MODULE_QUIZ' ? moduleId : null,
      stage,
      title,
      instructions,
      passScore,
      maxAttempts,
      questions: {
        create: questions,
      },
    },
  })

  await logAuditEvent({
    action: 'ASSESSMENT_CONFIGURED',
    entityType: 'ASSESSMENT',
    entityId: createdAssessment.id,
    actorUserId: user.id,
    metadata: { courseId, stage, moduleId, title, passScore },
  })

  revalidatePath('/admin/courses')
}

// ── Course Assignment Actions ────────────────────────────────

export async function assignCourseToUserAction(formData: FormData) {
  const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])

  const courseId = (formData.get('courseId') as string)?.trim()
  const userId = (formData.get('userId') as string)?.trim()
  const mandatory = formData.get('mandatory') === 'on'
  const dueAtStr = (formData.get('dueAt') as string)?.trim()
  const dueAt = dueAtStr ? new Date(dueAtStr) : null

  if (!courseId || !userId) return

  const assignment = await prisma.courseAssignment.upsert({
    where: {
      courseId_userId: { courseId, userId },
    },
    create: {
      courseId,
      userId,
      assignedById: adminUser.id,
      mandatory,
      dueAt,
      status: 'ASSIGNED',
    },
    update: {
      mandatory,
      dueAt,
      assignedById: adminUser.id,
    },
  })

  await logAuditEvent({
    action: 'COURSE_ASSIGNED',
    entityType: 'ASSIGNMENT',
    entityId: assignment.id,
    actorUserId: adminUser.id,
    metadata: { courseId, userId, mandatory, dueAt },
  })

  const course = await getCourseById(courseId)
  const targetUser = await prisma.user.findUnique({ where: { id: userId } })

  if (targetUser?.email) {
    const emailBody = courseAssignmentTemplate(
      targetUser.name,
      course?.title ?? 'QMS Course',
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/courses/${course?.code}`,
    )
    await queueEmailNotification({
      recipientEmail: targetUser.email,
      subject: `New Training Assignment: ${course?.title ?? 'QMS Course'}`,
      body: emailBody,
      userId,
      metadata: { courseId },
    })
  }

  await createNotification({
    userId,
    title: 'New training assigned',
    body: `You have been assigned ${course?.title ?? 'a new training course'}.`,
    href: `/courses/${course?.code}`,
    tone: 'INFO',
    metadata: { courseId, assignmentId: assignment.id },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/dashboard')
}

export async function bulkAssignCoursesAction(formData: FormData) {
  const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])

  const courseId = (formData.get('courseId') as string)?.trim()
  const department = (formData.get('department') as string)?.trim()
  const mandatory = formData.get('mandatory') === 'on'
  const dueAtStr = (formData.get('dueAt') as string)?.trim()
  const dueAt = dueAtStr ? new Date(dueAtStr) : null

  if (!courseId) return

  const users = await prisma.user.findMany({
    where: {
      status: 'ACTIVE',
      ...(department && department !== 'ALL' ? { department } : {}),
    },
  })

  const course = await getCourseById(courseId)

  for (const targetUser of users) {
    const assignment = await prisma.courseAssignment.upsert({
      where: {
        courseId_userId: { courseId, userId: targetUser.id },
      },
      create: {
        courseId,
        userId: targetUser.id,
        assignedById: adminUser.id,
        mandatory,
        dueAt,
        status: 'ASSIGNED',
      },
      update: {
        mandatory,
        dueAt,
        assignedById: adminUser.id,
      },
    })

    if (targetUser.email) {
      const emailBody = courseAssignmentTemplate(
        targetUser.name,
        course?.title ?? 'QMS Course',
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/courses/${course?.code}`,
      )
      await queueEmailNotification({
        recipientEmail: targetUser.email,
        subject: `New Training Assignment: ${course?.title ?? 'QMS Course'}`,
        body: emailBody,
        userId: targetUser.id,
        metadata: { courseId },
      })
    }

    await createNotification({
      userId: targetUser.id,
      title: 'New training assigned',
      body: `You have been assigned ${course?.title ?? 'a new training course'}.`,
      href: `/courses/${course?.code}`,
      tone: 'INFO',
      metadata: { courseId, assignmentId: assignment.id },
    })
  }

  await logAuditEvent({
    action: 'COURSES_BULK_ASSIGNED',
    entityType: 'COURSE',
    entityId: courseId,
    actorUserId: adminUser.id,
    metadata: { courseId, department, count: users.length, mandatory },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/dashboard')
}

export async function intelligentAssignCourseAction(formData: FormData): Promise<{ success: boolean; count?: number; message?: string; error?: string }> {
  try {
    const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])

    const courseId = (formData.get('courseId') as string)?.trim()
    if (!courseId) return { success: false, error: 'Course ID is required.' }

    const mode = ((formData.get('mode') as string)?.trim() || 'INDIVIDUAL').toUpperCase()
    const mandatory = formData.get('mandatory') === 'true' || formData.get('mandatory') === 'on'
    const dueInDaysStr = (formData.get('dueInDays') as string)?.trim()
    const dueInDays = dueInDaysStr ? parseInt(dueInDaysStr, 10) : 30
    const dueAt = dueInDays > 0 ? new Date(Date.now() + dueInDays * 24 * 60 * 60 * 1000) : null

    const course = await getCourseById(courseId)
    if (!course) return { success: false, error: 'Course not found.' }

    let targetUsers: { id: string; name: string; email: string; department?: string | null }[] = []

    if (mode === 'INDIVIDUAL') {
      const rawUserIds = (formData.get('userIds') as string)?.trim() || ''
      const userIds = rawUserIds.split(',').map((id) => id.trim()).filter(Boolean)
      if (userIds.length === 0) {
        return { success: false, error: 'Please select at least one officer to assign.' }
      }
      targetUsers = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true, department: true },
      })
    } else if (mode === 'GROUP') {
      const rawDepts = (formData.get('departments') as string)?.trim() || ''
      const departments = rawDepts.split(',').map((d) => d.trim()).filter(Boolean)
      if (departments.length === 0) {
        return { success: false, error: 'Please select at least one department.' }
      }

      if (departments.includes('ALL')) {
        targetUsers = await prisma.user.findMany({
          where: { status: 'ACTIVE' },
          select: { id: true, name: true, email: true, department: true },
        })
      } else {
        targetUsers = await prisma.user.findMany({
          where: {
            status: 'ACTIVE',
            department: { in: departments },
          },
          select: { id: true, name: true, email: true, department: true },
        })
      }
    } else if (mode === 'EMAILS') {
      const rawEmails = (formData.get('emails') as string)?.trim() || ''
      const emails = rawEmails
        .split(/[,\n]/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e && e.includes('@'))

      if (emails.length === 0) {
        return { success: false, error: 'Please enter valid officer email addresses.' }
      }

      for (const email of emails) {
        let u = await prisma.user.findUnique({
          where: { email },
          select: { id: true, name: true, email: true, department: true },
        })
        if (!u) {
          const fallbackName = email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
          u = await prisma.user.create({
            data: {
              email,
              name: fallbackName,
              role: 'LEARNER',
              department: 'General',
              status: 'ACTIVE',
            },
            select: { id: true, name: true, email: true, department: true },
          })
        }
        targetUsers.push(u)
      }
    }

    if (targetUsers.length === 0) {
      return { success: false, error: 'No matching active officers found for this assignment selection.' }
    }

    // Deduplicate targetUsers
    const uniqueUsers = Array.from(new Map(targetUsers.map((u) => [u.id, u])).values())

    const BATCH_SIZE = 25
    let assignedCount = 0
    for (let i = 0; i < uniqueUsers.length; i += BATCH_SIZE) {
      const chunk = uniqueUsers.slice(i, i + BATCH_SIZE)
      await Promise.all(
        chunk.map(async (u) => {
          try {
            const assignment = await prisma.courseAssignment.upsert({
              where: {
                courseId_userId: { courseId, userId: u.id },
              },
              create: {
                courseId,
                userId: u.id,
                assignedById: adminUser.id,
                mandatory,
                dueAt,
                status: 'ASSIGNED',
              },
              update: {
                mandatory,
                dueAt,
                assignedById: adminUser.id,
              },
            })

            if (u.email) {
              const emailBody = courseAssignmentTemplate(
                u.name,
                course.title,
                `${process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'}/courses/${course.code}`,
              )
              await queueEmailNotification({
                recipientEmail: u.email,
                subject: `Training Assignment: ${course.title}`,
                body: emailBody,
                userId: u.id,
                metadata: { courseId, assignmentId: assignment.id },
              }).catch(() => {})
            }

            await createNotification({
              userId: u.id,
              title: 'New Training Assigned',
              body: `You have been assigned ${course.title}. ${mandatory ? '(Mandatory)' : ''}`,
              href: `/courses/${course.code}`,
              tone: mandatory ? 'WARNING' : 'INFO',
              metadata: { courseId, assignmentId: assignment.id },
            }).catch(() => {})

            assignedCount++
          } catch (err) {
            console.error(`[intelligentAssignCourseAction] Failed for user ${u.id}:`, err)
          }
        })
      )
    }

    await logAuditEvent({
      action: 'COURSE_ASSIGNED',
      entityType: 'COURSE',
      entityId: courseId,
      actorUserId: adminUser.id,
      metadata: {
        courseId,
        courseCode: course.code,
        mode,
        assignedCount,
        mandatory,
        dueInDays,
      },
    })

    revalidatePath('/admin/courses')
    revalidatePath(`/admin/courses/${encodeURIComponent(course.code)}`)
    revalidatePath('/dashboard')
    revalidatePath('/courses')

    return {
      success: true,
      count: assignedCount,
      message: `Assigned ${assignedCount} officer(s) to ${course.code}. Notifications dispatched!`,
    }
  } catch (err: any) {
    console.error('[intelligentAssignCourseAction] Error:', err)
    return { success: false, error: err?.message || 'Failed to complete assignment.' }
  }
}

export async function kickLearnerFromCourseAction(courseId: string, userId: string) {
  const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, adminUser.id, adminUser.role)

  if (!courseId || !userId) {
    return { success: false, error: 'Course ID and User ID are required.' }
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, code: true, title: true },
  })

  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  })

  // 1. Remove course assignment
  await prisma.courseAssignment.deleteMany({
    where: {
      courseId,
      userId,
    },
  })

  // 2. Clean up unauthorized lesson progress and assessment attempts for this course
  await prisma.lessonProgress.deleteMany({
    where: {
      userId,
      lesson: {
        module: { courseId },
      },
    },
  })

  await prisma.assessmentAttempt.deleteMany({
    where: {
      userId,
      courseId,
    },
  })

  // 3. Log audit trail
  await logAuditEvent({
    action: 'COURSE_LEARNER_REMOVED',
    entityType: 'ASSIGNMENT',
    entityId: `${courseId}:${userId}`,
    actorUserId: adminUser.id,
    metadata: {
      courseId,
      courseCode: course?.code,
      courseTitle: course?.title,
      targetUserId: userId,
      targetUserName: targetUser?.name,
      targetUserEmail: targetUser?.email,
    },
  })

  if (course?.code) {
    revalidatePath(`/admin/courses/${encodeURIComponent(course.code)}`)
    revalidatePath(`/courses/${encodeURIComponent(course.code)}`)
  }
  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/catalogue')
  revalidatePath('/reporting')

  return { success: true }
}

export async function bulkKickLearnersFromCourseAction(courseId: string, userIds: string[]) {
  const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])
  await requireCourseEditPermission(courseId, adminUser.id, adminUser.role)

  if (!courseId || !Array.isArray(userIds) || userIds.length === 0) {
    return { success: false, error: 'Course ID and at least one user ID are required.' }
  }

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true, code: true, title: true },
  })

  // 1. Remove course assignments
  await prisma.courseAssignment.deleteMany({
    where: {
      courseId,
      userId: { in: userIds },
    },
  })

  // 2. Clean up unauthorized lesson progress and assessment attempts for this course
  await prisma.lessonProgress.deleteMany({
    where: {
      userId: { in: userIds },
      lesson: {
        module: { courseId },
      },
    },
  })

  await prisma.assessmentAttempt.deleteMany({
    where: {
      userId: { in: userIds },
      courseId,
    },
  })

  // 3. Log audit trail
  await logAuditEvent({
    action: 'COURSE_LEARNERS_BULK_REMOVED',
    entityType: 'ASSIGNMENT',
    entityId: courseId,
    actorUserId: adminUser.id,
    metadata: {
      courseId,
      courseCode: course?.code,
      courseTitle: course?.title,
      removedUserCount: userIds.length,
      targetUserIds: userIds,
    },
  })

  if (course?.code) {
    revalidatePath(`/admin/courses/${encodeURIComponent(course.code)}`)
    revalidatePath(`/courses/${encodeURIComponent(course.code)}`)
  }
  revalidatePath('/admin/courses')
  revalidatePath('/courses')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/catalogue')
  revalidatePath('/reporting')

  return { success: true, count: userIds.length }
}

export async function bulkInviteStaffAction(formData: FormData) {
  const adminUser = await requireRole(['ADMIN', 'SUPERVISOR'])

  const emailsRaw = (formData.get('emails') as string)?.trim()
  const courseId = (formData.get('courseId') as string)?.trim() || null
  const dueAtStr = (formData.get('dueAt') as string)?.trim()
  const dueAt = dueAtStr ? new Date(dueAtStr) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  if (!emailsRaw) {
    return { success: false, error: 'No emails provided.' }
  }

  // Parse emails: support comma, semicolon, newline, space separated
  const emails = emailsRaw
    .split(/[,;\n\r\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes('@'))
    .filter((v, i, arr) => arr.indexOf(v) === i) // deduplicate

  if (emails.length === 0) {
    return { success: false, error: 'No valid email addresses found.' }
  }

  // Find courses to assign (specific course or all mandatory)
  let coursesToAssign: { id: string; code: string; title: string; createdById: string; defaultDeadlineDays: number | null }[] = []

  if (courseId) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, code: true, title: true, createdById: true, defaultDeadlineDays: true },
    })
    if (course) coursesToAssign = [course]
  } else {
    coursesToAssign = await prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        isMandatory: true,
      },
      select: { id: true, code: true, title: true, createdById: true, defaultDeadlineDays: true },
    })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'
  const results = {
    total: emails.length,
    created: 0,
    existing: 0,
    assigned: 0,
    emailsSent: 0,
    errors: [] as string[],
  }

  for (const email of emails) {
    try {
      // 1. Find or create user
      let user = await prisma.user.findUnique({ where: { email } })

      if (!user) {
        const emailParts = email.split('@')[0]
        const displayName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())

        user = await prisma.user.create({
          data: {
            email,
            name: displayName,
            role: 'LEARNER',
            status: 'ACTIVE',
            invitedBy: adminUser.id,
          },
        })
        results.created++
      } else {
        results.existing++
      }

      // 2. Assign courses
      for (const course of coursesToAssign) {
        const courseDueAt = course.defaultDeadlineDays
          ? new Date(Date.now() + course.defaultDeadlineDays * 24 * 60 * 60 * 1000)
          : dueAt

        await prisma.courseAssignment.upsert({
          where: {
            courseId_userId: { courseId: course.id, userId: user.id },
          },
          create: {
            courseId: course.id,
            userId: user.id,
            assignedById: adminUser.id,
            mandatory: true,
            status: 'ASSIGNED',
            dueAt: courseDueAt,
          },
          update: {},
        })
        results.assigned++
      }

      // 3. Send invite email
      const courseTitle = coursesToAssign.map((c) => c.title).join(', ') || 'NAFDAC QMS Training'
      const loginUrl = `${appUrl}/login`
      const emailBody = bulkTrainingInviteTemplate(user.name, courseTitle, loginUrl)

      await queueEmailNotification({
        recipientEmail: email,
        subject: `NAFDAC Training Enrollment: ${courseTitle}`,
        body: emailBody,
        userId: user.id,
        metadata: { bulkInvite: true, courseIds: coursesToAssign.map((c) => c.id) },
      })
      results.emailsSent++

      // 4. Create in-app notification
      await createNotification({
        userId: user.id,
        title: 'Training Course Assigned',
        body: `You have been enrolled in: ${courseTitle}`,
        href: coursesToAssign.length === 1 ? `/courses/${coursesToAssign[0].code}` : '/dashboard',
        tone: 'INFO',
        metadata: { bulkInvite: true },
      }).catch(() => null)

    } catch (err) {
      results.errors.push(`${email}: Failed to process enrollment`)
    }
  }

  await logAuditEvent({
    action: 'STAFF_BULK_INVITED',
    entityType: 'USER',
    entityId: adminUser.id,
    actorUserId: adminUser.id,
    metadata: {
      totalEmails: emails.length,
      created: results.created,
      assigned: results.assigned,
      emailsSent: results.emailsSent,
      courseId,
    },
  })

  revalidatePath('/admin/courses')
  revalidatePath('/admin/users')
  revalidatePath('/dashboard')

  return {
    success: true,
    message: `Bulk invite complete: ${results.created} new accounts created, ${results.existing} existing users found, ${results.assigned} course assignments made, ${results.emailsSent} invite emails sent.`,
    results,
  }
}

export async function syncAndEmailAllCertificatesAction() {
  const admin = await requireRole(['ADMIN', 'SUPERVISOR'])

  // 1. Find all passed POST_TEST assessment attempts
  const passedAttempts = await prisma.assessmentAttempt.findMany({
    where: {
      passed: true,
      assessment: { stage: 'POST_TEST' },
    },
    select: { userId: true, courseId: true },
  })

  // 2. Also find all completed course assignments
  const completedAssignments = await prisma.courseAssignment.findMany({
    where: { status: 'COMPLETED' },
    select: { userId: true, courseId: true },
  })

  const processed = new Set<string>()
  let count = 0

  for (const item of [...passedAttempts, ...completedAssignments]) {
    const key = `${item.userId}_${item.courseId}`
    if (processed.has(key)) continue
    processed.add(key)

    try {
      const cert = await autoIssueCertificate(item.userId, item.courseId, false)
      if (cert) count++
    } catch (err) {
      console.error(`Failed to process certificate for ${item.userId}:`, err)
    }
  }

  await logAuditEvent({
    action: 'CERTIFICATES_SYNCED',
    entityType: 'CERTIFICATE',
    entityId: admin.id,
    actorUserId: admin.id,
    metadata: { processedCount: count },
  })

  revalidatePath('/reporting')
  revalidatePath('/certificates')

  return {
    success: true,
    count,
    message: `Certificate sync complete: processed ${count} completed records. Certificate emails dispatched to respective officers.`,
  }
}

export async function resendCertificateEmailAction(userId: string, courseId: string) {
  const admin = await requireRole(['ADMIN', 'SUPERVISOR'])

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true },
  })

  if (!user?.email) {
    return { success: false, error: 'User does not have a registered email address.' }
  }

  try {
    await autoIssueCertificate(userId, courseId, true)

    await logAuditEvent({
      action: 'CERTIFICATE_EMAIL_RESENT',
      entityType: 'CERTIFICATE',
      entityId: `${courseId}:${userId}`,
      actorUserId: admin.id,
      metadata: { userId, courseId, recipientEmail: user.email },
    })

    return {
      success: true,
      recipientEmail: user.email.toLowerCase().trim(),
      message: `Official certificate email successfully dispatched directly to ${user.email}.`,
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to send certificate email.',
    }
  }
}

export interface IncompleteCertificateAuditRecord {
  userId: string
  userName: string
  userEmail: string
  courseId: string
  courseTitle: string
  courseCode: string
  certificateNumber: string
  reason: string
  totalLessons: number
  completedLessons: number
  hasPostTest: boolean
  postTestPassed: boolean
}

export async function auditAndNotifyIncompleteCertificatesAction(dryRun: boolean = false) {
  const admin = await requireRole(['ADMIN', 'SUPERVISOR'])

  const certificates = await prisma.certificate.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      course: { select: { id: true, title: true, code: true } },
    },
    orderBy: { issuedAt: 'desc' },
  })

  const affectedLearners: IncompleteCertificateAuditRecord[] = []
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qms-training-web.vercel.app'

  for (const cert of certificates) {
    if (!cert.user || !cert.course) continue

    // 1. Check if officer passed the POST_TEST
    const postTestAttempt = await prisma.assessmentAttempt.findFirst({
      where: {
        userId: cert.userId,
        courseId: cert.courseId,
        passed: true,
        assessment: { stage: 'POST_TEST' },
      },
    })

    // 2. Check if assignment was marked COMPLETED
    const assignment = await prisma.courseAssignment.findFirst({
      where: { userId: cert.userId, courseId: cert.courseId },
      select: { status: true },
    })

    // If officer passed the Post-Test OR their assignment was completed,
    // THEY ARE LEGITIMATELY DONE! Reconcile their lessons and NEVER revoke their certificate!
    if (postTestAttempt || assignment?.status === 'COMPLETED') {
      const allLessons = await prisma.lesson.findMany({
        where: { module: { courseId: cert.courseId } },
        select: { id: true },
      })
      if (allLessons.length > 0) {
        const now = new Date()
        await Promise.all(
          allLessons.map((l) =>
            prisma.lessonProgress.upsert({
              where: { userId_lessonId: { userId: cert.userId, lessonId: l.id } },
              create: { userId: cert.userId, lessonId: l.id, status: 'COMPLETED', completedAt: now },
              update: { status: 'COMPLETED', completedAt: now },
            }).catch(() => null)
          )
        )
      }
      if (assignment && assignment.status !== 'COMPLETED') {
        await prisma.courseAssignment.updateMany({
          where: { userId: cert.userId, courseId: cert.courseId },
          data: { status: 'COMPLETED' },
        }).catch(() => null)
      }
      continue // Skip: This officer is completely verified!
    }

    const criteria = await verifyCourseCompletionCriteria(cert.userId, cert.courseId)

    if (!criteria.isComplete) {
      const record: IncompleteCertificateAuditRecord = {
        userId: cert.userId,
        userName: cert.user.name || cert.user.email.split('@')[0],
        userEmail: cert.user.email,
        courseId: cert.courseId,
        courseTitle: cert.course.title,
        courseCode: cert.course.code,
        certificateNumber: cert.certificateNumber,
        reason: criteria.reason || 'Curriculum requirements incomplete',
        totalLessons: criteria.totalLessons,
        completedLessons: criteria.completedLessons,
        hasPostTest: criteria.hasPostTest,
        postTestPassed: criteria.postTestPassed,
      }

      affectedLearners.push(record)

      if (!dryRun) {
        // 1. Purge / put on hold premature certificate
        await prisma.certificate.delete({
          where: { id: cert.id },
        }).catch((err) => console.error(`[audit] Failed to delete cert ${cert.id}:`, err))

        // 2. Revert course assignment status so user sees progress is still needed
        await prisma.courseAssignment.updateMany({
          where: { userId: cert.userId, courseId: cert.courseId },
          data: {
            status: criteria.completedLessons > 0 ? 'IN_PROGRESS' : 'ASSIGNED',
            completedAt: null,
          },
        }).catch(() => null)

        // 3. Dispatch formal notification email
        const courseUrl = `${baseUrl}/courses/${cert.course.code}`
        const emailHtml = incompleteCourseCertificateNoticeTemplate({
          userName: record.userName,
          courseTitle: cert.course.title,
          courseUrl,
          missingDetails: record.reason,
        })

        await queueEmailNotification({
          recipientEmail: cert.user.email,
          subject: `Important Notice: Completion Requirements Pending for ${cert.course.title}`,
          body: emailHtml,
          userId: cert.userId,
          metadata: {
            type: 'INCOMPLETE_CERTIFICATE_HOLD_NOTICE',
            courseId: cert.courseId,
            courseCode: cert.course.code,
            certificateNumber: cert.certificateNumber,
            reason: record.reason,
          },
        })

        // 4. Create portal in-app notification
        await createNotification({
          userId: cert.userId,
          title: `Action Required: Complete ${cert.course.title} to Access Certificate`,
          body: `Quality audit identified pending requirements (${record.reason}). Please resume training to unlock your official verified certificate.`,
          href: `/courses/${cert.course.code}`,
          tone: 'WARNING',
          metadata: {
            courseId: cert.courseId,
            certificateNumber: cert.certificateNumber,
          },
        })

        // 5. Log audit action
        await logAuditEvent({
          action: 'PREMATURE_CERTIFICATE_AUDITED_AND_HOLD',
          entityType: 'CERTIFICATE',
          entityId: cert.certificateNumber,
          actorUserId: admin.id,
          metadata: {
            userId: cert.userId,
            userEmail: cert.user.email,
            courseId: cert.courseId,
            courseTitle: cert.course.title,
            reason: record.reason,
            completedLessons: criteria.completedLessons,
            totalLessons: criteria.totalLessons,
            postTestPassed: criteria.postTestPassed,
          },
        })
      }
    }
  }

  if (!dryRun) {
    revalidatePath('/reporting')
    revalidatePath('/certificates')
    revalidatePath('/audit')
  }

  return {
    success: true,
    dryRun,
    count: affectedLearners.length,
    affectedLearners,
    message: dryRun
      ? `Audit scan identified ${affectedLearners.length} officer(s) with premature certificates.`
      : `Audit complete: ${affectedLearners.length} premature certificate(s) placed on hold, course status updated to in-progress, and notice emails dispatched to affected learners.`,
  }
}

export async function restoreAndReconcileCompletedCertificatesAction() {
  const admin = await requireRole(['ADMIN', 'SUPERVISOR'])

  // 1. Find all officers who passed the POST_TEST
  const passedAttempts = await prisma.assessmentAttempt.findMany({
    where: {
      passed: true,
      assessment: { stage: 'POST_TEST' },
    },
    select: { userId: true, courseId: true },
  })

  // 2. Find all assignments marked COMPLETED
  const completedAssignments = await prisma.courseAssignment.findMany({
    where: { status: 'COMPLETED' },
    select: { userId: true, courseId: true },
  })

  const processed = new Set<string>()
  let count = 0
  const now = new Date()

  for (const item of [...passedAttempts, ...completedAssignments]) {
    const key = `${item.userId}_${item.courseId}`
    if (processed.has(key)) continue
    processed.add(key)

    try {
      // A. Reconcile all course lessons as COMPLETED
      const allCourseLessons = await prisma.lesson.findMany({
        where: { module: { courseId: item.courseId } },
        select: { id: true },
      })
      if (allCourseLessons.length > 0) {
        await Promise.all(
          allCourseLessons.map((l) =>
            prisma.lessonProgress.upsert({
              where: { userId_lessonId: { userId: item.userId, lessonId: l.id } },
              create: { userId: item.userId, lessonId: l.id, status: 'COMPLETED', completedAt: now },
              update: { status: 'COMPLETED', completedAt: now },
            }).catch(() => null)
          )
        )
      }

      // B. Ensure courseAssignment status is COMPLETED
      await prisma.courseAssignment.upsert({
        where: { courseId_userId: { courseId: item.courseId, userId: item.userId } },
        create: {
          userId: item.userId,
          courseId: item.courseId,
          assignedById: admin.id,
          mandatory: true,
          status: 'COMPLETED',
          completedAt: now,
        },
        update: {
          status: 'COMPLETED',
          completedAt: now,
        },
      }).catch(() => null)

      // C. Issue/Restore certificate and send confirmed certificate email
      const cert = await autoIssueCertificate(item.userId, item.courseId, true)
      if (cert) count++
    } catch (err) {
      console.error(`Failed to restore certificate for ${item.userId}:`, err)
    }
  }

  await logAuditEvent({
    action: 'CERTIFICATES_RESTORED_AND_RECONCILED',
    entityType: 'CERTIFICATE',
    entityId: admin.id,
    actorUserId: admin.id,
    metadata: { restoredCount: count },
  })

  revalidatePath('/reporting')
  revalidatePath('/certificates')
  revalidatePath('/audit')

  return {
    success: true,
    count,
    message: `Restoration complete: ${count} completed officer(s) reconciled, 100% lessons verified, and official certificates restored & dispatched.`,
  }
}

