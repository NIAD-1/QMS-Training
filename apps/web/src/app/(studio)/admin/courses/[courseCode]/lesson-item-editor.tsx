'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateLessonAction, deleteLessonAction } from '@/modules/admin/actions'
import { SectionEditorClient } from './section-editor-client'

type Lesson = {
  id: string
  title: string
  lessonType: string
  contentBody?: string | null
  slideDeckUrl?: string | null
  resourceUrl?: string | null
  streamEmbedUrl?: string | null
  streamVideoUrl?: string | null
  durationMinutes?: number | null
  isRequired?: boolean
}

type Props = {
  courseId: string
  moduleId: string
  lesson: Lesson
}

export function LessonItemEditor({ courseId, moduleId, lesson }: Props) {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [showSections, setShowSections] = useState(false)
  const [isPending, startTransition] = useTransition()

  // File uploading and parsing states for edit mode
  const [editFile, setEditFile] = useState<File | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [newParsedSections, setNewParsedSections] = useState<any[] | null>(null)

  // Detect if this lesson has parsed sections
  let parsedSections: Array<{ order: number; title: string; body: string; bgColor: string; layout: 'default' | 'centered' | 'title-only'; animation: 'fade-up' | 'fade-in' | 'slide-left' | 'slide-right' | 'scale-up' | 'zoom' }> | null = null
  try {
    if (lesson.lessonType === 'SLIDE_DECK' && lesson.contentBody && lesson.contentBody.startsWith('[')) {
      const parsed = JSON.parse(lesson.contentBody)
      parsedSections = parsed.map((s: any) => ({
        ...s,
        animation: s.animation || 'fade-up'
      }))
    }
  } catch { /* not JSON */ }

  // Form states
  const [title, setTitle] = useState(lesson.title)
  const [durationMinutes, setDurationMinutes] = useState(lesson.durationMinutes?.toString() || '')
  const [isRequired, setIsRequired] = useState(!!lesson.isRequired)
  
  // Dynamic fields
  const [contentBody, setContentBody] = useState(lesson.contentBody || '')
  const [slideDeckUrl, setSlideDeckUrl] = useState(lesson.slideDeckUrl || '')
  const [streamEmbedUrl, setStreamEmbedUrl] = useState(lesson.streamEmbedUrl || '')
  const [resourceUrl, setResourceUrl] = useState(lesson.resourceUrl || '')

  function lessonTypeIcon(type: string) {
    switch (type) {
      case 'READING':
        return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
      case 'SLIDE_DECK':
        return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
      case 'DOCUMENT':
        return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
      default:
        return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
    }
  }

  const handleEditFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null
    setEditFile(selectedFile)
    if (selectedFile) {
      if (title.startsWith('Slide') || title.startsWith('Page') || !title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ""))
      }
    }
  }

  const [isVideoUploading, setIsVideoUploading] = useState(false)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null)
  const [videoUploadSuccess, setVideoUploadSuccess] = useState<string | null>(null)

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsVideoUploading(true)
    setVideoUploadProgress(10)
    setVideoUploadError(null)
    setVideoUploadSuccess(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const progressTimer = setInterval(() => {
        setVideoUploadProgress((p) => (p < 85 ? p + 15 : p))
      }, 300)

      const res = await fetch('/api/admin/upload-video', {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressTimer)

      if (!res.ok) {
        let errorMsg = 'Failed to upload video'
        try {
          const data = await res.json()
          errorMsg = data.error || errorMsg
        } catch {
          if (res.status === 413 || res.status === 502 || res.status === 504) {
            errorMsg = 'This video file is too large for direct cloud server upload (exceeds 6MB server limit). Please paste the video URL or SharePoint link into the field below.'
          } else {
            errorMsg = 'Direct file upload is not supported on this cloud host. Please paste the video link into the URL field below.'
          }
        }
        throw new Error(errorMsg)
      }

      let data: any
      try {
        data = await res.json()
      } catch {
        throw new Error('This video file is too large for cloud server upload (exceeds 6MB limit). Please paste the video link directly into the URL box below.')
      }

      setVideoUploadProgress(100)
      setStreamEmbedUrl(data.url)
      setVideoUploadSuccess(`✓ Uploaded "${file.name}" successfully! Saved for in-page playback.`)
      if (!title || title.toLowerCase().includes('untitled')) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
    } catch (err: any) {
      setVideoUploadError(err?.message || 'Video upload failed.')
    } finally {
      setIsVideoUploading(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete the lesson "${lesson.title}"?`)) return
    
    startTransition(async () => {
      try {
        const res = await deleteLessonAction(courseId, moduleId, lesson.id)
        if (res && (res as any).success === false) {
          alert((res as any).error || 'Failed to delete lesson.')
          return
        }
        router.refresh()
      } catch (err: any) {
        alert(err?.message || 'Failed to delete lesson.')
        console.error(err)
      }
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    
    let finalUrl = slideDeckUrl
    let finalContentBody = contentBody

    const formData = new FormData()
    formData.append('title', title)
    formData.append('durationMinutes', durationMinutes)
    formData.append('isRequired', isRequired ? 'on' : 'off')
    formData.append('lessonType', lesson.lessonType)

    if (lesson.lessonType === 'READING' || lesson.lessonType === 'SMART_DECK') {
      formData.append('contentBody', finalContentBody)
    } else if (lesson.lessonType === 'SLIDE_DECK') {
      formData.append('slideDeckUrl', finalUrl)
      formData.append('contentBody', finalContentBody)
    } else if (lesson.lessonType === 'VIDEO') {
      formData.append('streamEmbedUrl', streamEmbedUrl)
    } else if (lesson.lessonType === 'DOCUMENT') {
      formData.append('resourceUrl', resourceUrl)
    }

    startTransition(async () => {
      try {
        await updateLessonAction(courseId, moduleId, lesson.id, formData)
        setIsEditing(false)
        setEditFile(null)
        setNewParsedSections(null)
        router.refresh()
      } catch (err) {
        alert('Failed to save lesson.')
        console.error(err)
      }
    })
  }

  if (isEditing) {
    return (
      <form onSubmit={handleSave} style={{
        padding: '1rem',
        background: '#f8fafc',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
        margin: '0.5rem 0',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        textAlign: 'left'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Lesson Title</label>
          <input
            required
            value={title}
            onChange={e => setTitle(e.target.value)}
            style={{
              padding: '0.4rem 0.6rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '0.85rem',
              outline: 'none',
              width: '100%'
            }}
          />
        </div>

        {/* Dynamic content fields based on type */}
        {lesson.lessonType === 'READING' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Reading Content</label>
            <textarea
              required
              rows={4}
              value={contentBody}
              onChange={e => setContentBody(e.target.value)}
              style={{
                padding: '0.4rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                fontFamily: 'inherit',
                width: '100%',
                resize: 'vertical'
              }}
            />
          </div>
        )}

        {lesson.lessonType === 'SMART_DECK' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Slides JSON</label>
            <textarea
              required
              rows={6}
              value={contentBody}
              onChange={e => setContentBody(e.target.value)}
              style={{
                padding: '0.4rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                fontFamily: 'monospace',
                width: '100%',
                resize: 'vertical'
              }}
            />
          </div>
        )}

        {lesson.lessonType === 'SLIDE_DECK' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {/* File Upload & Parse inside Edit Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>
                Upload & Convert File to Sections (.PPTX, .PDF, or .DOCX)
              </label>
              <input 
                type="file" 
                accept=".ppt,.pptx,.pdf,.doc,.docx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleEditFileChange}
                disabled={isPending || isUploading}
                style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem' }}
              />
              {isParsing && (
                <p style={{ fontSize: '0.75rem', color: '#0d83c2', margin: '4px 0 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ display: 'inline-block', width: '10px', height: '10px', border: '2px solid #e2e8f0', borderTopColor: '#0d83c2', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  Parsing file into sections...
                </p>
              )}
              {newParsedSections && (
                <p style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, margin: '4px 0 0 0' }}>
                  ✓ Extracted {newParsedSections.length} sections successfully
                </p>
              )}
              {errorMsg && <p style={{ fontSize: '0.75rem', color: '#ef4444', margin: '4px 0 0 0' }}>{errorMsg}</p>}
            </div>

            {/* URL/Embed input as fallback */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Or Slide Deck URL / Embed Link</label>
              <input
                value={slideDeckUrl}
                onChange={e => setSlideDeckUrl(e.target.value)}
                placeholder="https://..."
                style={{
                  padding: '0.4rem 0.6rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                  width: '100%'
                }}
              />
            </div>

            {isUploading && (
              <div style={{ marginTop: '0.5rem' }}>
                <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', background: '#10b981', width: `${uploadProgress}%`, transition: 'width 0.2s' }} />
                </div>
                <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', margin: 0 }}>Uploading presentation: {uploadProgress}%</p>
              </div>
            )}
          </div>
        )}

        {lesson.lessonType === 'VIDEO' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {/* Direct Video File Upload */}
            <div style={{
              background: '#f8fafc',
              border: '1px dashed #94a3b8',
              borderRadius: '8px',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span>📁</span>
                <span>Upload Video File (.mp4, .webm, .mov) — Plays All in One Place</span>
              </label>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                Upload your downloaded MP4 file directly so it plays inside the Academy player for all officers without Microsoft login or Firefox iframe errors.
              </p>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/ogg"
                onChange={handleVideoFileUpload}
                disabled={isVideoUploading || isPending}
                style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}
              />
              {isVideoUploading && (
                <div style={{ marginTop: '0.4rem' }}>
                  <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#10b981', width: `${videoUploadProgress}%`, transition: 'width 0.2s' }} />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>Uploading video: {videoUploadProgress}%</span>
                </div>
              )}
              {videoUploadSuccess && (
                <p style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600, margin: '0.25rem 0 0' }}>{videoUploadSuccess}</p>
              )}
              {videoUploadError && (
                <p style={{ fontSize: '0.78rem', color: '#ef4444', fontWeight: 600, margin: '0.25rem 0 0' }}>{videoUploadError}</p>
              )}
            </div>

            {/* Video URL or Embed */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>
                Or Video URL / Stream Embed Link
              </label>
              <input
                required
                value={streamEmbedUrl}
                onChange={e => setStreamEmbedUrl(e.target.value)}
                placeholder="/uploads/videos/... or https://..."
                style={{
                  padding: '0.4rem 0.6rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                  width: '100%',
                  background: streamEmbedUrl?.startsWith('/uploads/') ? '#f0fdf4' : '#ffffff'
                }}
              />
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                {streamEmbedUrl?.startsWith('/uploads/') ? '✓ Local video file ready for in-page HTML5 playback.' : 'Direct .mp4 file URL or Microsoft Stream embed link.'}
              </span>
            </div>
          </div>
        )}

        {lesson.lessonType === 'DOCUMENT' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Document URL</label>
            <input
              required
              value={resourceUrl}
              onChange={e => setResourceUrl(e.target.value)}
              style={{
                padding: '0.4rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                width: '100%'
              }}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Duration (mins)</label>
            <input
              type="number"
              value={durationMinutes}
              onChange={e => setDurationMinutes(e.target.value)}
              style={{
                padding: '0.4rem 0.6rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                width: '100%'
              }}
            />
          </div>

          <label style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: '#475569',
            marginTop: '1.2rem',
            cursor: 'pointer'
          }}>
            <input
              type="checkbox"
              checked={isRequired}
              onChange={e => setIsRequired(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            Required
          </label>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false)
              setEditFile(null)
              setNewParsedSections(null)
              setErrorMsg(null)
            }}
            disabled={isPending || isUploading}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: 'white',
              color: '#475569',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending || isUploading || isParsing}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '6px',
              border: 'none',
              background: '#0d83c2',
              color: 'white',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {isUploading ? 'Uploading...' : isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <div>
      <div className="outline-lesson-item group" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'relative',
        width: '100%'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
          <span className="lesson-type-icon">{lessonTypeIcon(lesson.lessonType)}</span>
          <span className="lesson-title-text" style={{ flex: 1, textAlign: 'left' }}>{lesson.title}</span>
          {lesson.lessonType === 'SLIDE_DECK' && (
            <button
              type="button"
              onClick={() => {
                if (parsedSections && parsedSections.length > 0) {
                  setShowSections(!showSections)
                } else {
                  setIsEditing(true)
                }
              }}
              style={{
                fontSize: '0.65rem', fontWeight: 700,
                color: parsedSections && parsedSections.length > 0 ? '#059669' : '#64748b',
                background: parsedSections && parsedSections.length > 0 ? 'rgba(5,150,105,0.08)' : 'rgba(100,116,139,0.08)',
                padding: '0.1rem 0.4rem',
                borderRadius: '8px', border: 'none', cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
              title={parsedSections && parsedSections.length > 0 ? "Toggle section editor" : "Click to edit, upload a file, and generate sections"}
            >
              {parsedSections && parsedSections.length > 0 ? `${parsedSections.length} sections` : '0 sections (Convert File)'}
            </button>
          )}
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginLeft: '0.5rem'
        }}>
          {/* Edit Button */}
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s',
            }}
            title="Edit lesson"
            onMouseEnter={(e) => (e.currentTarget.style.color = '#3b82f6')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>

          {/* Delete Button */}
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s',
            }}
            title="Delete lesson"
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>

      {/* Section Editor (expandable) */}
      {showSections && parsedSections && parsedSections.length > 0 && (
        <SectionEditorClient
          courseId={courseId}
          moduleId={moduleId}
          lessonId={lesson.id}
          lessonTitle={lesson.title}
          sections={parsedSections}
        />
      )}
    </div>
  )
}
