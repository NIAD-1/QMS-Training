'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createLessonAction } from '@/modules/admin/actions'
import { PPTUploadClient } from './ppt-upload-client'

type ModuleItem = {
  id: string
  title: string
}

type Props = {
  courseId: string
  modules: ModuleItem[]
}

export function AddContentClient({ courseId, modules }: Props) {
  const router = useRouter()

  // Form states
  const [activeTile, setActiveTile] = useState<'TEXT' | 'PPT' | 'VIDEO' | 'DOC' | null>(null)
  const [selectedModuleId, setSelectedModuleId] = useState<string>(modules[0]?.id || '')

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ moduleId: string; tile?: 'TEXT' | 'PPT' | 'VIDEO' | 'DOC' }>
      if (custom.detail?.moduleId) {
        setSelectedModuleId(custom.detail.moduleId)
        if (custom.detail.tile) {
          setActiveTile(custom.detail.tile)
        } else if (!activeTile) {
          setActiveTile('VIDEO')
        }
      }
    }
    window.addEventListener('select-target-module', handler)
    return () => window.removeEventListener('select-target-module', handler)
  }, [activeTile])
  
  // Text Lesson
  const [textTitle, setTextTitle] = useState('')
  const [textContent, setTextContent] = useState('')

  // Video Lesson
  const [videoTitle, setVideoTitle] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [isVideoUploading, setIsVideoUploading] = useState(false)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null)

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsVideoUploading(true)
    setVideoUploadProgress(15)
    setVideoUploadError(null)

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
      setVideoUrl(data.url)
      if (!videoTitle) {
        setVideoTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
      setFeedback({ type: 'success', text: `✓ Video "${file.name}" uploaded successfully! Ready to add.` })
    } catch (err: any) {
      setVideoUploadError(err?.message || 'Video upload failed.')
      setFeedback({ type: 'error', text: err?.message || 'Video upload failed.' })
    } finally {
      setIsVideoUploading(false)
    }
  }

  // Slide Deck URL Embed
  const [slideTitle, setSlideTitle] = useState('')
  const [slideUrl, setSlideUrl] = useState('')

  // Document
  const [docTitle, setDocTitle] = useState('')
  const [docUrl, setDocUrl] = useState('')

  // UI status
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleAddText = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!textTitle.trim() || !textContent.trim()) {
      setFeedback({ type: 'error', text: 'Please provide both a Lesson Title and Content Body.' })
      return
    }

    setIsSubmitting(true)
    setFeedback(null)
    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('lessonType', 'READING')
      formData.append('title', textTitle.trim())
      formData.append('contentBody', textContent.trim())

      await createLessonAction(courseId, selectedModuleId, formData)
      setTextTitle('')
      setTextContent('')
      setFeedback({ type: 'success', text: '✓ Text Lesson successfully added to module!' })
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setFeedback({ type: 'error', text: err?.message || 'Failed to add text lesson.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!videoTitle.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a Lesson Title for the video.' })
      return
    }
    if (!videoUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please enter or paste the Stream / SharePoint video URL.' })
      return
    }

    setIsSubmitting(true)
    setFeedback(null)
    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('lessonType', 'VIDEO')
      formData.append('title', videoTitle.trim())
      formData.append('streamEmbedUrl', videoUrl.trim())

      await createLessonAction(courseId, selectedModuleId, formData)
      setVideoTitle('')
      setVideoUrl('')
      setFeedback({ type: 'success', text: '✓ Video Lesson successfully added to module!' })
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setFeedback({ type: 'error', text: err?.message || 'Failed to add video lesson.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddSlideUrl = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!slideTitle.trim() || !slideUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please provide both a Title and Embed URL.' })
      return
    }

    setIsSubmitting(true)
    setFeedback(null)
    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('lessonType', 'SLIDE_DECK')
      formData.append('title', slideTitle.trim())
      formData.append('slideDeckUrl', slideUrl.trim())

      await createLessonAction(courseId, selectedModuleId, formData)
      setSlideTitle('')
      setSlideUrl('')
      setFeedback({ type: 'success', text: '✓ Slide Deck link successfully added to module!' })
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setFeedback({ type: 'error', text: err?.message || 'Failed to add presentation link.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!docTitle.trim() || !docUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please provide both a Title and Document URL.' })
      return
    }

    setIsSubmitting(true)
    setFeedback(null)
    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('lessonType', 'DOCUMENT')
      formData.append('title', docTitle.trim())
      formData.append('resourceUrl', docUrl.trim())

      await createLessonAction(courseId, selectedModuleId, formData)
      setDocTitle('')
      setDocUrl('')
      setFeedback({ type: 'success', text: '✓ Document link successfully added to module!' })
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setFeedback({ type: 'error', text: err?.message || 'Failed to add document link.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const moduleSelector = (
    <div className="premium-input-wrap" style={{ marginBottom: '0.85rem' }}>
      <label style={{ fontWeight: 600, color: '#1e293b' }}>Target Module *</label>
      <select 
        value={selectedModuleId} 
        onChange={e => { setSelectedModuleId(e.target.value); setFeedback(null) }}
        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 500 }}
      >
        {modules.map((m, idx) => (
          <option key={m.id} value={m.id}>
            Module {idx + 1}: {m.title}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="premium-editor-section" id="add-content-section">
      <div className="section-header-block">
        <h2>Add Content to Course</h2>
        <p>Select a format below to add reading materials, presentations, videos, or documents to any module.</p>
      </div>

      {feedback && (
        <div style={{
          marginBottom: '1rem',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          fontWeight: 600,
          fontSize: '0.88rem',
          backgroundColor: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
          color: feedback.type === 'success' ? '#059669' : '#dc2626',
          border: `1px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`
        }}>
          {feedback.text}
        </div>
      )}

      <div className="premium-content-tiles">
        {/* Text & Reading */}
        <details className="premium-tile-card text-tile" open={activeTile === 'TEXT'}>
          <summary onClick={() => setFeedback(null)}>
            <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg></div>
            <div className="tile-text">
              <strong>Text &amp; Reading</strong>
              <p>Write or paste instructional text directly.</p>
            </div>
          </summary>
          <div className="tile-form-expand">
            <form onSubmit={handleAddText}>
              {moduleSelector}
              <div className="premium-input-wrap">
                <label>Lesson Title *</label>
                <input 
                  required 
                  placeholder="e.g., SOP Overview & Scope" 
                  value={textTitle}
                  onChange={e => setTextTitle(e.target.value)}
                />
              </div>
              <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                <label>Content Body *</label>
                <textarea 
                  rows={6} 
                  required 
                  placeholder="Start typing or paste lesson content..."
                  value={textContent}
                  onChange={e => setTextContent(e.target.value)}
                />
              </div>
              <button 
                type="submit" 
                className="premium-btn-primary" 
                style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Adding...' : 'Add Text Lesson'}
              </button>
            </form>
          </div>
        </details>

        {/* Slide Deck */}
        <details className="premium-tile-card ppt-tile" open={activeTile === 'PPT'}>
          <summary onClick={() => setFeedback(null)}>
            <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg></div>
            <div className="tile-text">
              <strong>Slide Deck (PPTX / PDF)</strong>
              <p>Upload a presentation file (.pptx, .pdf) or Embed from SharePoint.</p>
            </div>
          </summary>
          <div className="tile-form-expand">
            <PPTUploadClient 
              courseId={courseId} 
              moduleId={selectedModuleId} 
              modules={modules} 
            />

            <hr style={{ margin: '1.5rem 0', border: 'none', borderTop: '1px solid #e2e8f0' }} />
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem', fontWeight: 600 }}>OR: Embed via URL</p>

            <form onSubmit={handleAddSlideUrl}>
              {moduleSelector}
              <div className="premium-input-wrap">
                <label>Lesson Title *</label>
                <input 
                  required 
                  placeholder="e.g., SOP Slide Deck Presentation" 
                  value={slideTitle}
                  onChange={e => setSlideTitle(e.target.value)}
                />
              </div>
              <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                <label>Embed URL / Link *</label>
                <input 
                  required 
                  placeholder="https://nafdacng.sharepoint.com/..." 
                  value={slideUrl}
                  onChange={e => setSlideUrl(e.target.value)}
                />
              </div>
              <button 
                type="submit" 
                className="premium-btn-primary" 
                style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Adding...' : 'Add Embed URL'}
              </button>
            </form>
          </div>
        </details>

        {/* Video Lesson */}
        <details className="premium-tile-card video-tile" open={true}>
          <summary onClick={() => setFeedback(null)}>
            <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg></div>
            <div className="tile-text">
              <strong>Video Lesson</strong>
              <p>Embed a video from Microsoft Stream or SharePoint.</p>
            </div>
          </summary>
          <div className="tile-form-expand">
            <form onSubmit={handleAddVideo}>
              {moduleSelector}

              {/* Direct Video File Upload */}
              <div style={{
                background: '#f8fafc',
                border: '1px dashed #94a3b8',
                borderRadius: '8px',
                padding: '0.85rem',
                marginBottom: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem'
              }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span>📁</span>
                  <span>Upload Video File (.mp4, .webm, .mov)</span>
                </label>
                <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                  Upload your downloaded MP4 file directly so it plays in one place inside the Academy player without SharePoint login or browser blocks.
                </p>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/ogg"
                  onChange={handleVideoFileUpload}
                  disabled={isVideoUploading || isSubmitting}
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
                {videoUploadError && (
                  <p style={{ fontSize: '0.75rem', color: '#ef4444', margin: '0.25rem 0 0' }}>{videoUploadError}</p>
                )}
              </div>

              <div className="premium-input-wrap">
                <label>Lesson Title *</label>
                <input 
                  required 
                  placeholder="e.g., SOP Walkthrough Tutorial" 
                  value={videoTitle}
                  onChange={e => { setVideoTitle(e.target.value); setFeedback(null) }}
                />
              </div>
              <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                <label>Video URL or Stream Embed Link *</label>
                <input 
                  required 
                  placeholder="/uploads/videos/... or https://..." 
                  value={videoUrl}
                  onChange={e => { setVideoUrl(e.target.value); setFeedback(null) }}
                  style={{
                    background: videoUrl.startsWith('/uploads/') ? '#f0fdf4' : '#ffffff'
                  }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.2rem', display: 'block' }}>
                  {videoUrl.startsWith('/uploads/') ? '✓ Local video file attached for in-page HTML5 playback.' : 'Paste an MP4 URL or Microsoft Stream embed link.'}
                </span>
              </div>
              <button 
                type="submit" 
                className="premium-btn-primary" 
                style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Adding Video...' : 'Add Video'}
              </button>
            </form>
          </div>
        </details>

        {/* Document */}
        <details className="premium-tile-card doc-tile" open={activeTile === 'DOC'}>
          <summary onClick={() => setFeedback(null)}>
            <div className="tile-icon-bg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg></div>
            <div className="tile-text">
              <strong>Word / PDF Document</strong>
              <p>Link a reference document for trainees.</p>
            </div>
          </summary>
          <div className="tile-form-expand">
            <form onSubmit={handleAddDoc}>
              {moduleSelector}
              <div className="premium-input-wrap">
                <label>Lesson Title *</label>
                <input 
                  required 
                  placeholder="e.g., Downloadable SOP Reference" 
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                />
              </div>
              <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                <label>Document Link URL *</label>
                <input 
                  required 
                  placeholder="https://nafdacng.sharepoint.com/..." 
                  value={docUrl}
                  onChange={e => setDocUrl(e.target.value)}
                />
              </div>
              <button 
                type="submit" 
                className="premium-btn-primary" 
                style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Adding...' : 'Add Document'}
              </button>
            </form>
          </div>
        </details>
      </div>
    </div>
  )
}
