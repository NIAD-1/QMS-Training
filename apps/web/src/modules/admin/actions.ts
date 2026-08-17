'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import crypto from 'crypto'

import { adminDb } from '@/lib/firebase-admin'
import { queueEmailNotification } from '@/lib/email-sender'
import { courseAssignmentTemplate } from '@/lib/email-templates'
import { requireRole } from '@/modules/auth/authorization'
import { getCourseById } from '@/modules/courses/repository'
import type { AssessmentStage, CourseStatus, CourseVisibility, LessonType } from '@/modules/courses/types'
import { createNotification } from '@/modules/notifications/repository'
import { validateInput, CreateCourseSchema, UpdateCourseSchema, CreateModuleSchema, CreateLessonSchema, CreateAssessmentSchema, AssignCourseToUserSchema, BulkAssignCoursesSchema } from '@/lib/validators'

// ── Course Actions ───────────────────────────────────────────

export async function createCourseAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  try {
    const input = validateInput(CreateCourseSchema, {
      code: (formData.get('code') as string)?.trim().toUpperCase(),
      title: (formData.get('title') as string)?.trim(),
      description: (formData.get('description') as string)?.trim(),
      category: (formData.get('category') as string)?.trim() || undefined,
      isMandatory: false,
      visibility: 'PRIVATE',
      defaultDeadlineDays: undefined,
      certificateExpiryDays: undefined,
    })

    // Check for duplicate code
    const existing = await adminDb.collection('courses').where('code', '==', input.code).get()
    if (!existing.empty) {
      throw new Error('A course with this code already exists')
    }

    const now = new Date().toISOString()
    const ref = await adminDb.collection('courses').add({
      code: input.code,
      title: input.title,
      description: input.description,
      category: input.category ?? null,
      status: 'DRAFT' as CourseStatus,
      isMandatory: input.isMandatory,
      visibility: input.visibility as CourseVisibility,
      defaultDeadlineDays: input.defaultDeadlineDays ?? null,
      certificateExpiryDays: input.certificateExpiryDays ?? null,
      createdById: user.id,
      publishedAt: null,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    })

    const initialModuleTitle = (formData.get('initialModuleTitle') as string)?.trim()
    const initialLessonTitle = (formData.get('initialLessonTitle') as string)?.trim()
    const initialLessonDescription = (formData.get('initialLessonDescription') as string)?.trim() || null
    const initialLessonType = normalizeLessonType(formData.get('initialLessonType') as string)
    const initialLessonBody = (formData.get('initialLessonBody') as string)?.trim() || null
    const initialSlideDeckUrl = (formData.get('initialSlideDeckUrl') as string)?.trim() || null
    const initialResourceUrl = (formData.get('initialResourceUrl') as string)?.trim() || null
    const initialStreamEmbedUrl = (formData.get('initialStreamEmbedUrl') as string)?.trim() || null
    const initialStreamVideoUrl = (formData.get('initialStreamVideoUrl') as string)?.trim() || null
    const initialDurationMinutes = parseInt(formData.get('initialDurationMinutes') as string) || null

    if (initialLessonTitle || initialLessonBody || initialSlideDeckUrl || initialResourceUrl || initialStreamEmbedUrl || initialStreamVideoUrl) {
      const moduleRef = await adminDb
        .collection('courses')
        .doc(ref.id)
        .collection('modules')
        .add({
          courseId: ref.id,
          title: initialModuleTitle || 'Course introduction',
          description: null,
          sortOrder: 0,
          createdAt: now,
          updatedAt: now,
        })

      await moduleRef.collection('lessons').add({
        moduleId: moduleRef.id,
        title: initialLessonTitle || `${input.title} overview`,
        lessonType: initialLessonType,
        description: initialLessonDescription,
        summary: null,
        thumbnailUrl: null,
        contentBody: initialLessonBody,
        slideDeckUrl: initialSlideDeckUrl,
        resourceUrl: initialResourceUrl,
        streamEmbedUrl: initialStreamEmbedUrl,
        streamVideoUrl: initialStreamVideoUrl,
        streamVideoId: null,
        durationMinutes: initialDurationMinutes,
        sortOrder: 0,
        isRequired: true,
        createdAt: now,
        updatedAt: now,
      })
    }

    await logAuditEvent(user.id, 'course.created', 'course', ref.id, { code: input.code, title: input.title })

    revalidatePath('/admin/courses')
    revalidatePath('/courses')
    redirect(`/admin/courses/${encodeURIComponent(input.code)}`)
  } catch (error) {
    console.error('[createCourseAction] Error:', error)
    throw error
  }
}

export async function updateCourseAction(courseId: string, formData: FormData) {
  const user = await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim()
  const category = (formData.get('category') as string)?.trim() || null

  if (!title || !description) return

  await adminDb.collection('courses').doc(courseId).update({
    title,
    description,
    category,
    updatedAt: new Date().toISOString(),
  })

  await logAuditEvent(user.id, 'course.updated', 'course', courseId, { title })

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function publishCourseAction(courseId: string) {
  const user = await requireRole(['ADMIN'])

  const now = new Date().toISOString()
  await adminDb.collection('courses').doc(courseId).update({
    status: 'PUBLISHED' as CourseStatus,
    publishedAt: now,
    updatedAt: now,
  })

  await logAuditEvent(user.id, 'course.published', 'course', courseId)

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function archiveCourseAction(courseId: string) {
  const user = await requireRole(['ADMIN'])

  const now = new Date().toISOString()
  await adminDb.collection('courses').doc(courseId).update({
    status: 'ARCHIVED' as CourseStatus,
    archivedAt: now,
    updatedAt: now,
  })

  await logAuditEvent(user.id, 'course.archived', 'course', courseId)

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

export async function deleteCourseAction(courseId: string) {
  const user = await requireRole(['ADMIN'])

  await adminDb.collection('courses').doc(courseId).delete()
  await logAuditEvent(user.id, 'course.deleted', 'course', courseId)

  revalidatePath('/admin/courses')
  revalidatePath('/courses')
}

// ── Module Actions ───────────────────────────────────────────

export async function createModuleAction(courseId: string, formData: FormData) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null
  const sortOrder = parseInt(formData.get('sortOrder') as string) || 0

  if (!title) return

  const now = new Date().toISOString()
  await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .add({ title, description, sortOrder, courseId, createdAt: now, updatedAt: now })

  revalidatePath('/admin/courses')
}

// ── Lesson Actions ───────────────────────────────────────────

export async function createLessonAction(courseId: string, moduleId: string, formData: FormData) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null
  const summary = (formData.get('summary') as string)?.trim() || null
  const lessonType = normalizeLessonType(formData.get('lessonType') as string)
  const contentBody = (formData.get('contentBody') as string)?.trim() || null
  const slideDeckUrl = (formData.get('slideDeckUrl') as string)?.trim() || null
  const resourceUrl = (formData.get('resourceUrl') as string)?.trim() || null
  const streamEmbedUrl = (formData.get('streamEmbedUrl') as string)?.trim() || null
  const streamVideoUrl = (formData.get('streamVideoUrl') as string)?.trim() || null
  const durationMinutes = parseInt(formData.get('durationMinutes') as string) || null
  const sortOrder = parseInt(formData.get('sortOrder') as string) || 0
  const isRequired = formData.get('isRequired') === 'on'

  if (!title) return

  const now = new Date().toISOString()
  await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .doc(moduleId)
    .collection('lessons')
    .add({
      title,
      description,
      summary,
      lessonType,
      contentBody,
      slideDeckUrl,
      resourceUrl,
      streamEmbedUrl,
      streamVideoUrl,
      streamVideoId: null,
      thumbnailUrl: null,
      durationMinutes,
      sortOrder,
      isRequired,
      moduleId,
      createdAt: now,
      updatedAt: now,
    })

  revalidatePath('/admin/courses')
}

export async function updateLessonAction(courseId: string, moduleId: string, lessonId: string, formData: FormData) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const description = (formData.get('description') as string)?.trim() || null
  const summary = (formData.get('summary') as string)?.trim() || null
  const contentBody = (formData.get('contentBody') as string)?.trim() || null
  const slideDeckUrl = (formData.get('slideDeckUrl') as string)?.trim() || null
  const resourceUrl = (formData.get('resourceUrl') as string)?.trim() || null
  const streamEmbedUrl = (formData.get('streamEmbedUrl') as string)?.trim() || null
  const streamVideoUrl = (formData.get('streamVideoUrl') as string)?.trim() || null
  const durationMinutes = parseInt(formData.get('durationMinutes') as string) || null
  const sortOrder = parseInt(formData.get('sortOrder') as string) || 0
  const isRequired = formData.get('isRequired') === 'on'

  if (!title) return

  const now = new Date().toISOString()
  await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .doc(moduleId)
    .collection('lessons')
    .doc(lessonId)
    .update({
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
      updatedAt: now,
    })

  revalidatePath('/admin/courses')
}

export async function deleteLessonAction(courseId: string, moduleId: string, lessonId: string) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  await adminDb
    .collection('courses')
    .doc(courseId)
    .collection('modules')
    .doc(moduleId)
    .collection('lessons')
    .doc(lessonId)
    .delete()

  revalidatePath('/admin/courses')
}

function normalizeLessonType(value: string | null): LessonType {
  if (value === 'READING' || value === 'SLIDE_DECK' || value === 'DOCUMENT' || value === 'SMART_DECK') {
    return value
  }

  return 'VIDEO'
}

// ── Assessment Actions ───────────────────────────────────────

export async function createAssessmentAction(courseId: string, moduleId: string, formData: FormData) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const instructions = (formData.get('instructions') as string)?.trim() || null
  const questionText = (formData.get('questionText') as string)?.trim()
  const optionA = (formData.get('optionA') as string)?.trim()
  const optionB = (formData.get('optionB') as string)?.trim()
  const optionC = (formData.get('optionC') as string)?.trim()
  const optionD = (formData.get('optionD') as string)?.trim()
  const correctAnswer = (formData.get('correctAnswer') as string)?.trim()

  if (!title || !questionText || !optionA || !optionB || !correctAnswer) return

  const now = new Date().toISOString()
  
  const options = [optionA, optionB]
  if (optionC) options.push(optionC)
  if (optionD) options.push(optionD)

  await adminDb.collection('assessments').add({
    courseId,
    moduleId,
    title,
    instructions,
    passScore: 100, // 1 question = 100% required
    maxAttempts: null,
    questions: [
      {
        id: crypto.randomUUID(),
        questionText,
        questionType: 'MULTIPLE_CHOICE',
        answerOptions: options,
        correctAnswer,
        explanation: null,
        sortOrder: 0
      }
    ],
    createdAt: now,
    updatedAt: now,
  })

  revalidatePath('/admin/courses')
}

// ── Course Settings Actions ──────────────────────────────────

export async function updateCourseSettingsAction(courseId: string, formData: FormData) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const isMandatory = formData.get('isMandatory') === 'on'
  const visibility = (formData.get('visibility') as string) === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE'
  const defaultDeadlineDays = parseInt(formData.get('defaultDeadlineDays') as string) || null
  const certificateExpiryDays = parseInt(formData.get('certificateExpiryDays') as string) || null

  await adminDb.collection('courses').doc(courseId).update({
    isMandatory,
    visibility,
    defaultDeadlineDays,
    certificateExpiryDays,
    updatedAt: new Date().toISOString(),
  })

  revalidatePath('/admin/courses')
}

// ── Pre-Test & Post-Test Actions ─────────────────────────────

export async function createPrePostTestAction(courseId: string, stage: 'PRE_TEST' | 'POST_TEST', formData: FormData) {
  await requireRole(['ADMIN', 'SUPERVISOR'])

  const title = (formData.get('title') as string)?.trim()
  const instructions = (formData.get('instructions') as string)?.trim() || null
  const passScore = parseInt(formData.get('passScore') as string) || (stage === 'POST_TEST' ? 70 : 0)
  const maxAttempts = parseInt(formData.get('maxAttempts') as string) || null

  // Parse questions — they arrive as questionText_0, optionA_0, etc.
  const questions: {
    id: string
    questionText: string
    questionType: string
    answerOptions: string[]
    correctAnswer: string
    explanation: string | null
    sortOrder: number
  }[] = []

  for (let i = 0; i < 50; i++) {
    const qText = (formData.get(`questionText_${i}`) as string)?.trim()
    if (!qText) break

    const optA = (formData.get(`optionA_${i}`) as string)?.trim()
    const optB = (formData.get(`optionB_${i}`) as string)?.trim()
    const optC = (formData.get(`optionC_${i}`) as string)?.trim()
    const optD = (formData.get(`optionD_${i}`) as string)?.trim()
    const correct = (formData.get(`correctAnswer_${i}`) as string)?.trim()

    if (!optA || !optB || !correct) continue

    const options = [optA, optB]
    if (optC) options.push(optC)
    if (optD) options.push(optD)

    questions.push({
      id: crypto.randomUUID(),
      questionText: qText,
      questionType: 'MULTIPLE_CHOICE',
      answerOptions: options,
      correctAnswer: correct,
      explanation: null,
      sortOrder: i,
    })
  }

  if (!title || questions.length === 0) return

  // Remove existing pre/post-test of the same stage for this course
  const existingSnapshot = await adminDb
    .collection('assessments')
    .where('courseId', '==', courseId)
    .where('stage', '==', stage)
    .get()

  for (const doc of existingSnapshot.docs) {
    await doc.ref.delete()
  }

  const now = new Date().toISOString()
  await adminDb.collection('assessments').add({
    courseId,
    moduleId: null,
    title,
    instructions,
    passScore,
    maxAttempts,
    stage: stage as AssessmentStage,
    questions,
    createdAt: now,
    updatedAt: now,
  })

  revalidatePath('/admin/courses')
}

// ── Assignment Actions ───────────────────────────────────────

function calculateDueAt(formData: FormData) {
  const dueInDays = parseInt(formData.get('dueInDays') as string)
  const explicitDueAt = (formData.get('dueAt') as string) || null

  if (dueInDays > 0) {
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + dueInDays)
    dueDate.setHours(23, 59, 59, 999)
    return dueDate.toISOString()
  }

  return explicitDueAt
}

export async function assignCourseAction(formData: FormData) {
  const user = await requireRole(['ADMIN'])

  const courseId = formData.get('courseId') as string
  const userIds = Array.from(new Set(formData.getAll('userIds')
    .flatMap((value) => String(value).split(','))
    .map((s) => s.trim())
    .filter(Boolean)))
  const mandatory = formData.get('mandatory') === 'on'
  const dueAt = calculateDueAt(formData)

  if (!courseId || !userIds?.length) return

  const now = new Date().toISOString()
  const course = await getCourseById(courseId)
  const courseHref = course ? `/courses/${encodeURIComponent(course.code)}` : '/courses'

  for (const userId of userIds) {
    let shouldNotify = false
    const existing = await adminDb
      .collection('assignments')
      .where('courseId', '==', courseId)
      .where('userId', '==', userId)
      .get()

    if (existing.empty) {
      await adminDb.collection('assignments').add({
        courseId,
        userId,
        assignedById: user.id,
        mandatory,
        dueAt,
        assignedAt: now,
        completedAt: null,
        status: 'ASSIGNED',
        createdAt: now,
        updatedAt: now,
      })
      shouldNotify = true
    } else {
      const assignmentDoc = existing.docs[0]
      const currentStatus = assignmentDoc.data().status

      if (currentStatus !== 'COMPLETED') {
        await assignmentDoc.ref.update({
          mandatory,
          dueAt,
          status: 'ASSIGNED',
          completedAt: null,
          updatedAt: now,
        })
        shouldNotify = true
      }
    }

    if (shouldNotify) {
      await createNotification({
        userId,
        title: 'New course assignment',
        body: `${course?.title ?? 'A training course'} has been assigned to you${dueAt ? ` and is due ${new Date(dueAt).toLocaleDateString('en-GB')}` : ''}.`,
        href: courseHref,
        tone: dueAt ? 'WARNING' : 'INFO',
        metadata: { type: 'course_assignment', courseId },
        idempotencyKey: `assignment_${courseId}_${userId}`,
      })
      
      const userDoc = await adminDb.collection('users').doc(userId).get()
      if (userDoc.exists) {
        const u = userDoc.data()
        if (u?.email) {
          const courseUrl = process.env.NEXT_PUBLIC_APP_URL 
            ? `${process.env.NEXT_PUBLIC_APP_URL}${courseHref}` 
            : `https://qlms.netlify.app${courseHref}`
          const emailBody = courseAssignmentTemplate(u.name || 'Learner', course?.title ?? 'A training course', courseUrl)
          await queueEmailNotification(adminDb, userId, u.email, `New Training Assignment: ${course?.title ?? 'QMS Course'}`, emailBody, { courseId })
        }
      }
    }
  }

  await logAuditEvent(user.id, 'course.assigned', 'assignment', courseId, {
    userCount: userIds.length,
    mandatory,
  })

  revalidatePath('/admin/courses')
  revalidatePath('/dashboard')
}

export async function assignCourseToDepartmentAction(formData: FormData) {
  const user = await requireRole(['ADMIN'])

  const courseId = formData.get('courseId') as string
  const department = formData.get('department') as string
  const mandatory = formData.get('mandatory') === 'on'
  const dueAt = calculateDueAt(formData)

  if (!courseId || !department) return

  const usersSnapshot = await adminDb
    .collection('users')
    .where('department', '==', department)
    .where('status', '==', 'ACTIVE')
    .get()

  const now = new Date().toISOString()
  let assignedCount = 0
  const course = await getCourseById(courseId)
  const courseHref = course ? `/courses/${encodeURIComponent(course.code)}` : '/courses'

  for (const userDoc of usersSnapshot.docs) {
    let shouldNotify = false
    const existing = await adminDb
      .collection('assignments')
      .where('courseId', '==', courseId)
      .where('userId', '==', userDoc.id)
      .get()

    if (existing.empty) {
      await adminDb.collection('assignments').add({
        courseId,
        userId: userDoc.id,
        assignedById: user.id,
        mandatory,
        dueAt,
        assignedAt: now,
        completedAt: null,
        status: 'ASSIGNED',
        createdAt: now,
        updatedAt: now,
      })
      assignedCount++
      shouldNotify = true
    } else {
      const assignmentDoc = existing.docs[0]
      const currentStatus = assignmentDoc.data().status

      if (currentStatus !== 'COMPLETED') {
        await assignmentDoc.ref.update({
          mandatory,
          dueAt,
          status: 'ASSIGNED',
          completedAt: null,
          updatedAt: now,
        })
        assignedCount++
        shouldNotify = true
      }
    }

    if (shouldNotify) {
      await createNotification({
        userId: userDoc.id,
        title: 'New department training assignment',
        body: `${course?.title ?? 'A training course'} has been assigned to your department${dueAt ? ` and is due ${new Date(dueAt).toLocaleDateString('en-GB')}` : ''}.`,
        href: courseHref,
        tone: dueAt ? 'WARNING' : 'INFO',
        metadata: { type: 'department_course_assignment', courseId, department },
        idempotencyKey: `assignment_${courseId}_${userDoc.id}`,
      })

      const u = userDoc.data()
      if (u?.email) {
        const courseUrl = process.env.NEXT_PUBLIC_APP_URL 
          ? `${process.env.NEXT_PUBLIC_APP_URL}${courseHref}` 
          : `https://qlms.netlify.app${courseHref}`
        const emailBody = courseAssignmentTemplate(u.name || 'Learner', course?.title ?? 'A training course', courseUrl)
        await queueEmailNotification(adminDb, userDoc.id, u.email, `New Training Assignment: ${course?.title ?? 'QMS Course'}`, emailBody, { courseId })
      }
    }
  }

  await logAuditEvent(user.id, 'course.assigned_department', 'assignment', courseId, {
    department,
    assignedCount,
  })

  revalidatePath('/admin/courses')
}

// ── User Actions (Admin only) ────────────────────────────────

export async function createUserAction(formData: FormData) {
  const admin = await requireRole(['ADMIN'])

  const name = (formData.get('name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim()
  const role = (formData.get('role') as string) as 'LEARNER' | 'SUPERVISOR' | 'ADMIN' | 'AUDITOR'
  const department = (formData.get('department') as string)?.trim()
  const title = (formData.get('title') as string)?.trim() || ''

  if (!name || !email || !role || !department) return

  const now = new Date().toISOString()

  const { adminAuth } = await import('@/lib/firebase-admin')

  try {
    const authUser = await adminAuth.createUser({
      email,
      displayName: name,
      password: 'Nafdac@2024',
    })

    await adminAuth.setCustomUserClaims(authUser.uid, { role })

    await adminDb.collection('users').doc(authUser.uid).set({
      name,
      email,
      role,
      title,
      department,
      status: 'ACTIVE',
      managerId: null,
      employeeId: null,
      createdAt: now,
      updatedAt: now,
    })

    await logAuditEvent(admin.id, 'user.created', 'user', authUser.uid, { name, email, role })
  } catch {
    // User creation failed — Firebase Auth error (duplicate email, etc.)
  }

  revalidatePath('/admin/users')
}

export async function bulkCreateUsersAction(usersData: Array<{name: string, email: string, role: string, department: string, title?: string}>) {
  const admin = await requireRole(['ADMIN'])
  const { adminAuth } = await import('@/lib/firebase-admin')
  const now = new Date().toISOString()
  
  let successCount = 0

  for (const u of usersData) {
    if (!u.name || !u.email || !u.role || !u.department) continue

    const role = u.role === 'ADMIN' || u.role === 'SUPERVISOR' || u.role === 'AUDITOR' ? u.role : 'LEARNER'

    try {
      const authUser = await adminAuth.createUser({
        email: u.email,
        displayName: u.name,
        password: 'Nafdac@2024',
      })

      await adminAuth.setCustomUserClaims(authUser.uid, { role })

      await adminDb.collection('users').doc(authUser.uid).set({
        name: u.name,
        email: u.email,
        role,
        title: u.title || '',
        department: u.department,
        status: 'ACTIVE',
        managerId: null,
        employeeId: null,
        createdAt: now,
        updatedAt: now,
      })
      successCount++
    } catch {
      // Skip duplicate or invalid emails silently for bulk operations
    }
  }

  await logAuditEvent(admin.id, 'user.bulk_created', 'user', 'bulk', { count: successCount })

  revalidatePath('/admin/users')
  return { success: true, count: successCount }
}

export async function updateUserRoleAction(userId: string, newRole: string) {
  const admin = await requireRole(['ADMIN'])

  const { adminAuth } = await import('@/lib/firebase-admin')
  await adminAuth.setCustomUserClaims(userId, { role: newRole })

  await adminDb.collection('users').doc(userId).update({
    role: newRole,
    updatedAt: new Date().toISOString(),
  })

  await logAuditEvent(admin.id, 'user.role_changed', 'user', userId, { newRole })

  revalidatePath('/admin/users')
}

export async function deactivateUserAction(userId: string) {
  const admin = await requireRole(['ADMIN'])

  await adminDb.collection('users').doc(userId).update({
    status: 'INACTIVE',
    updatedAt: new Date().toISOString(),
  })

  await logAuditEvent(admin.id, 'user.deactivated', 'user', userId)

  revalidatePath('/admin/users')
}

export async function activateUserAction(userId: string) {
  const admin = await requireRole(['ADMIN'])

  await adminDb.collection('users').doc(userId).update({
    status: 'ACTIVE',
    updatedAt: new Date().toISOString(),
  })

  await logAuditEvent(admin.id, 'user.activated', 'user', userId)

  revalidatePath('/admin/users')
}

// ── Audit Logging ────────────────────────────────────────────

async function logAuditEvent(
  actorUserId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown>,
) {
  await adminDb.collection('audit_logs').add({
    actorUserId,
    action,
    entityType,
    entityId,
    metadata: metadata ?? null,
    createdAt: new Date().toISOString(),
  })
}
