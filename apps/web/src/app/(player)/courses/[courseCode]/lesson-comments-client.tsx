'use client'

import { useState, useEffect, useTransition, useCallback } from 'react'
import { getLessonCommentsAction, postLessonCommentAction, deleteLessonCommentAction } from '@/modules/learning/comments-actions'
import type { LessonCommentItem } from '@/modules/learning/comments-types'

type CurrentUserProps = {
  id: string
  name: string
  role: string
  department?: string | null
}

type Props = {
  courseId: string
  lessonId: string
  lessonTitle: string
  currentUser?: CurrentUserProps
}

function getInitials(name?: string | null): string {
  if (!name) return 'NO'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatRelativeTime(isoDate: string): string {
  try {
    const date = new Date(isoDate)
    const now = new Date()
    const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffSeconds < 45) return 'Just now'
    if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`
    if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`
    if (diffSeconds < 86400 * 2) return 'Yesterday'
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return 'Recently'
  }
}

function getRoleBadge(role?: string | null) {
  const r = (role || '').toUpperCase()
  if (r === 'ADMIN') {
    return {
      label: 'Admin',
      bg: '#fef2f2',
      color: '#991b1b',
      border: '#fecaca',
    }
  }
  if (r === 'SUPERVISOR') {
    return {
      label: 'Supervisor',
      bg: '#eff6ff',
      color: '#1e40af',
      border: '#bfdbfe',
    }
  }
  if (r === 'AUDITOR') {
    return {
      label: 'Auditor',
      bg: '#faf5ff',
      color: '#6b21a8',
      border: '#e9d5ff',
    }
  }
  return {
    label: 'Learner',
    bg: '#f0fdf4',
    color: '#166534',
    border: '#bbf7d0',
  }
}

export function LessonCommentsClient({ courseId, lessonId, lessonTitle, currentUser }: Props) {
  const [comments, setComments] = useState<LessonCommentItem[]>([])
  const [content, setContent] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const loadComments = useCallback(async () => {
    if (!lessonId) return
    setComments([])
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const data = await getLessonCommentsAction(lessonId)
      setComments(data)
    } catch {
      setErrorMessage('Failed to load discussion comments.')
    } finally {
      setIsLoading(false)
    }
  }, [lessonId])

  useEffect(() => {
    loadComments()
  }, [loadComments])

  const handlePostComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed || isSubmitting) return

    setIsSubmitting(true)
    setErrorMessage(null)

    // Optimistic comment item
    const tempId = `temp-${Date.now()}`
    const optimisticComment: LessonCommentItem = {
      id: tempId,
      lessonId,
      userId: currentUser?.id || 'temp-user',
      authorName: currentUser?.name || 'You',
      authorRole: currentUser?.role || 'LEARNER',
      authorDept: currentUser?.department || 'NAFDAC',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }

    setComments((prev) => [optimisticComment, ...prev])
    setContent('')

    try {
      const res = await postLessonCommentAction({
        courseId,
        lessonId,
        content: trimmed,
      })

      if (res.success && res.comment) {
        setComments((prev) => prev.map((c) => (c.id === tempId ? res.comment : c)))
      } else if (!res.success) {
        // Rollback
        setComments((prev) => prev.filter((c) => c.id !== tempId))
        setErrorMessage(res.error || 'Could not post comment.')
        setContent(trimmed)
      }
    } catch {
      setComments((prev) => prev.filter((c) => c.id !== tempId))
      setErrorMessage('Connection error while posting comment.')
      setContent(trimmed)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    if (deletingId) return
    if (!window.confirm('Are you sure you want to remove this comment?')) return

    setDeletingId(commentId)
    const prevComments = [...comments]
    setComments((prev) => prev.filter((c) => c.id !== commentId))

    try {
      const res = await deleteLessonCommentAction({ commentId, lessonId })
      if (!res.success) {
        setComments(prevComments)
        alert(res.error || 'Failed to delete comment.')
      }
    } catch {
      setComments(prevComments)
      alert('Network error while deleting comment.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handlePostComment()
    }
  }

  return (
    <section
      aria-label="Lesson Discussion & Comments"
      style={{
        marginTop: '2rem',
        paddingTop: '1.75rem',
        borderTop: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        padding: '1.5rem',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: '#ebf7ee',
              color: '#0f5132',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
            }}
          >
            💬
          </div>
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              Lesson Discussion & Notes
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                }}
              >
                {comments.length}
              </span>
            </h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
              Ask questions, discuss procedures, or leave training notes for &ldquo;{lessonTitle}&rdquo;
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadComments()}
          disabled={isLoading}
          style={{
            background: 'none',
            border: '1px solid #cbd5e1',
            borderRadius: '6px',
            padding: '4px 10px',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#475569',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
          title="Refresh discussion comments"
        >
          <span>🔄</span> {isLoading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>⚠️ {errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            style={{ background: 'none', border: 'none', color: '#991b1b', cursor: 'pointer', fontWeight: 'bold' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Comment Input Card */}
      <form
        onSubmit={handlePostComment}
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          {/* User Avatar */}
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            {getInitials(currentUser?.name)}
          </div>

          <div style={{ flex: 1 }}>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Share a comment, inquiry, or note on this lesson (visible to colleagues and instructors)...`}
              style={{
                width: '100%',
                padding: '0.75rem',
                fontSize: '0.88rem',
                color: '#0f172a',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                outline: 'none',
                resize: 'vertical',
                minHeight: '75px',
                lineHeight: 1.5,
                fontFamily: 'inherit',
                boxSizing: 'border-box',
                transition: 'border-color 0.15s ease',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#0f5132')}
              onBlur={(e) => (e.target.style.borderColor = '#cbd5e1')}
              maxLength={2000}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '0.5rem',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                💡 Tip: Press <kbd style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: '4px', fontSize: '0.7rem' }}>Cmd/Ctrl</kbd> + <kbd style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: '4px', fontSize: '0.7rem' }}>Enter</kbd> to submit
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.75rem', color: content.length > 1800 ? '#dc2626' : '#94a3b8' }}>
                  {content.length}/2,000
                </span>

                <button
                  type="submit"
                  disabled={isSubmitting || !content.trim()}
                  style={{
                    backgroundColor: content.trim() ? '#0f5132' : '#94a3b8',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.5rem 1.1rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: content.trim() && !isSubmitting ? 'pointer' : 'not-allowed',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
                      Posting...
                    </>
                  ) : (
                    <>
                      <span>💬</span> Post Comment
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Comments Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {isLoading && comments.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
            <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite', marginRight: '6px' }}>⏳</span>
            Loading lesson discussion...
          </div>
        ) : comments.length === 0 ? (
          <div
            style={{
              padding: '2.5rem 1.5rem',
              textAlign: 'center',
              backgroundColor: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: '10px',
            }}
          >
            <div style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>💭</div>
            <h4 style={{ margin: '0 0 0.35rem', fontSize: '0.95rem', fontWeight: 700, color: '#334155' }}>
              No comments on this lesson yet
            </h4>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b', maxWidth: '420px', marginLeft: 'auto', marginRight: 'auto' }}>
              Have a question about the SOP or regulation discussed in this lesson? Be the first to share an observation or question above.
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const badge = getRoleBadge(comment.authorRole)
            const isOwner = currentUser && comment.userId === currentUser.id
            const isPrivileged = currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'SUPERVISOR')
            const canDelete = isOwner || isPrivileged

            return (
              <div
                key={comment.id}
                style={{
                  display: 'flex',
                  gap: '0.85rem',
                  padding: '1rem',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  transition: 'background-color 0.15s ease',
                }}
              >
                {/* Author Avatar */}
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: comment.authorRole === 'ADMIN' ? '#991b1b' : comment.authorRole === 'SUPERVISOR' ? '#1e40af' : '#0f5132',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {getInitials(comment.authorName)}
                </div>

                {/* Comment Body */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                        {comment.authorName}
                      </span>

                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          backgroundColor: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          padding: '1px 6px',
                          borderRadius: '10px',
                          letterSpacing: '0.3px',
                          textTransform: 'uppercase',
                        }}
                      >
                        {badge.label}
                      </span>

                      {comment.authorDept && (
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          • {comment.authorDept}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <time
                        style={{ fontSize: '0.75rem', color: '#94a3b8' }}
                        dateTime={comment.createdAt}
                        title={new Date(comment.createdAt).toLocaleString('en-GB')}
                      >
                        {formatRelativeTime(comment.createdAt)}
                      </time>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(comment.id)}
                          disabled={deletingId === comment.id}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#94a3b8',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            transition: 'color 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#dc2626')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                          title="Delete comment"
                        >
                          {deletingId === comment.id ? 'Deleting...' : '🗑️'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Comment Text */}
                  <div
                    style={{
                      fontSize: '0.88rem',
                      color: '#334155',
                      lineHeight: 1.55,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {comment.content}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
