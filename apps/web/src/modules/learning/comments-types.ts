export type LessonCommentItem = {
  id: string
  lessonId: string
  userId: string
  authorName: string
  authorRole?: string | null
  authorDept?: string | null
  content: string
  createdAt: string // ISO date string
  updatedAt?: string // ISO date string
}

export type PostCommentInput = {
  courseId: string
  lessonId: string
  content: string
}

export type CommentActionResult =
  | { success: true; comment: LessonCommentItem; message?: string }
  | { success: false; error: string }
