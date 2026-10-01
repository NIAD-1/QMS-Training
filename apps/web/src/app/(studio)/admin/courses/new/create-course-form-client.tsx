'use client'

import { useState, useTransition, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createCourseAction } from '@/modules/admin/actions'
import { uploadVideoDirectToFirebase } from '@/lib/direct-video-upload'

const MAX_FILE_SIZE_MB = 50
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

const FILE_TYPE_LABELS: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/vnd.ms-powerpoint': 'PowerPoint (Legacy)',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
  'application/msword': 'Word (Legacy)',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word'
}

type StaffMember = {
  id: string
  name: string
  email: string
  department?: string | null
}

type Props = {
  allStaff?: StaffMember[]
}

export function CreateCourseFormClient({ allStaff = [] }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Form states
  const [code, setCode] = useState('')
  const [category, setCategory] = useState('Quality Management')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [objectivesText, setObjectivesText] = useState('')
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [moduleTitles, setModuleTitles] = useState<string[]>([
    'Module 1: Course Introduction & Overview',
    'Module 2: Core Protocols & SOP Guidelines'
  ])
  const [initialLessonTitle, setInitialLessonTitle] = useState('Introduction & Learning Objectives')
  const [initialLessonType, setInitialLessonType] = useState('READING')
  const [initialLessonBody, setInitialLessonBody] = useState('')
  const [initialStreamEmbedUrl, setInitialStreamEmbedUrl] = useState('')
  const [initialDurationMinutes, setInitialDurationMinutes] = useState('15')

  // Live interactive session states
  const [scheduleLiveSession, setScheduleLiveSession] = useState(false)
  const [liveTitle, setLiveTitle] = useState('')
  const [liveOrganizerName, setLiveOrganizerName] = useState('')
  const [liveStartsAt, setLiveStartsAt] = useState('')
  const [liveEndsAt, setLiveEndsAt] = useState('')
  const [liveDeliveryMode, setLiveDeliveryMode] = useState<'WEBRTC' | 'TEAMS' | 'STREAM'>('WEBRTC')
  const [liveTeamsJoinUrl, setLiveTeamsJoinUrl] = useState('')
  const [liveStreamUrl, setLiveStreamUrl] = useState('')
  const [liveVisibility, setLiveVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [liveAttendanceCode, setLiveAttendanceCode] = useState('')
  const [liveMaxParticipants, setLiveMaxParticipants] = useState('')
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([])
  const [liveManualEmails, setLiveManualEmails] = useState('')
  const [staffSearchQuery, setStaffSearchQuery] = useState('')

  // Presentation parsing and uploading states
  const [presentationFile, setPresentationFile] = useState<File | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isVideoUploading, setIsVideoUploading] = useState(false)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [parsedSections, setParsedSections] = useState<any[] | null>(null)

  const filteredStaff = allStaff.filter((s) => {
    const q = staffSearchQuery.toLowerCase()
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.department && s.department.toLowerCase().includes(q))
    )
  })

  const handleToggleStaff = (staffId: string) => {
    setSelectedStaffIds((prev) =>
      prev.includes(staffId) ? prev.filter((id) => id !== staffId) : [...prev, staffId]
    )
  }

  const handleSelectAllFilteredStaff = () => {
    const ids = filteredStaff.map((s) => s.id)
    setSelectedStaffIds((prev) => Array.from(new Set([...prev, ...ids])))
  }

  const handleDeselectAllStaff = () => {
    setSelectedStaffIds([])
  }

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsVideoUploading(true)
    setVideoUploadProgress(5)
    setErrorMsg(null)

    try {
      const result = await uploadVideoDirectToFirebase(file, (percent) => {
        setVideoUploadProgress(percent)
      })

      setVideoUploadProgress(100)
      setInitialStreamEmbedUrl(result.url)
      setSuccessMsg(`✓ Video "${file.name}" uploaded directly to Firebase Storage!`)
      if (!initialLessonTitle || initialLessonTitle === 'Introduction & Learning Objectives') {
        setInitialLessonTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Video upload failed.')
    } finally {
      setIsVideoUploading(false)
    }
  }

  const handleAddModule = () => {
    setModuleTitles(prev => [...prev, `Module ${prev.length + 1}: Module Title`])
  }

  const handleRemoveModule = (index: number) => {
    if (moduleTitles.length <= 1) return
    setModuleTitles(prev => prev.filter((_, i) => i !== index))
  }

  const handleModuleTitleChange = (index: number, val: string) => {
    setModuleTitles(prev => prev.map((t, i) => i === index ? val : t))
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setPresentationFile(file)
    setParsedSections(null)
    setErrorMsg(null)

    if (file) {
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ""))
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !title.trim() || !description.trim()) {
      alert('Please fill out all required course fields.')
      return
    }

    if (scheduleLiveSession) {
      if (!liveStartsAt) {
        alert('Please select a Start Date & Time for the scheduled live session, or untick the live session option.')
        return
      }
      if (liveDeliveryMode === 'TEAMS' && !liveTeamsJoinUrl.trim()) {
        alert('Please provide the Microsoft Teams meeting URL.')
        return
      }
      if (liveDeliveryMode === 'STREAM' && !liveStreamUrl.trim()) {
        alert('Please provide the Live Stream broadcast URL.')
        return
      }
    }

    startTransition(async () => {
      try {
        const formData = new FormData()
        formData.append('code', code)
        formData.append('category', category)
        formData.append('title', title)
        formData.append('description', description)
        formData.append('objectives', objectivesText)
        formData.append('visibility', visibility)
        
        moduleTitles.forEach((mTitle, idx) => {
          formData.append(`moduleTitle_${idx}`, mTitle)
        })

        formData.append('initialLessonTitle', initialLessonTitle)
        formData.append('initialLessonType', initialLessonType)
        formData.append('initialDurationMinutes', initialDurationMinutes)

        if (initialLessonType === 'READING') {
          formData.append('initialLessonBody', initialLessonBody)
        } else if (initialLessonType === 'SLIDE_DECK') {
          formData.append('initialSlideDeckUrl', initialStreamEmbedUrl)
          formData.append('initialLessonBody', initialLessonBody)
        } else if (initialLessonType === 'VIDEO') {
          formData.append('initialStreamEmbedUrl', initialStreamEmbedUrl)
        } else if (initialLessonType === 'DOCUMENT') {
          formData.append('initialResourceUrl', initialStreamEmbedUrl)
        }

        // Live interactive session fields
        formData.append('scheduleLiveSession', String(scheduleLiveSession))
        if (scheduleLiveSession) {
          formData.append('liveTitle', liveTitle.trim() || `${title} - Live Masterclass & Kickoff`)
          formData.append('liveOrganizerName', liveOrganizerName.trim())
          formData.append('liveStartsAt', liveStartsAt)
          if (liveEndsAt) formData.append('liveEndsAt', liveEndsAt)
          formData.append('liveTimezone', 'Africa/Lagos')
          formData.append('liveDeliveryMode', liveDeliveryMode)
          if (liveDeliveryMode === 'TEAMS') {
            formData.append('liveTeamsJoinUrl', liveTeamsJoinUrl.trim())
          } else if (liveDeliveryMode === 'STREAM') {
            formData.append('liveStreamUrl', liveStreamUrl.trim())
          }
          formData.append('liveVisibility', liveVisibility)
          if (liveAttendanceCode.trim()) formData.append('liveAttendanceCode', liveAttendanceCode.trim().toUpperCase())
          if (liveMaxParticipants.trim()) formData.append('liveMaxParticipants', liveMaxParticipants.trim())
          if (selectedStaffIds.length > 0) formData.append('liveInvitedUserIds', selectedStaffIds.join(','))
          if (liveManualEmails.trim()) formData.append('liveManualInviteEmails', liveManualEmails.trim())
        }

        const res = await createCourseAction(formData)
        if (res?.success && res?.redirectUrl) {
          router.push(res.redirectUrl)
        } else if (res?.error) {
          setErrorMsg(res.error)
          alert(res.error)
        }
      } catch (err: any) {
        if (err?.message === 'NEXT_REDIRECT') return
        const errorText = err?.message || 'Failed to create course. Please verify if the Course Code is unique.'
        if (errorText.includes('Server Action') || errorText.includes('was not found')) {
          alert('A new platform deployment was just completed. The page will reload now to connect to the latest version.')
          window.location.reload()
          return
        }
        setErrorMsg(errorText)
        alert(errorText)
        console.error(err)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="premium-glass-form" noValidate>
      {/* Success Message */}
      {successMsg && (
        <div role="alert" aria-live="polite" className="alert-success" style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          borderRadius: '8px',
          background: 'rgba(5,150,105,0.08)',
          border: '1px solid rgba(5,150,105,0.2)',
          color: '#059669',
          fontSize: '0.9rem',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          {successMsg}
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div role="alert" aria-live="assertive" className="alert-error" style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          borderRadius: '8px',
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)',
          color: '#dc2626',
          fontSize: '0.9rem',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <polyline points="12 16 12.01 16"></polyline>
          </svg>
          {errorMsg}
        </div>
      )}

      {/* Step 1: Course Identity */}
      <div style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid #eaeaea' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a', fontWeight: 600 }}>
          Step 1: Course Identity
        </h3>
        <div className="form-grid-2">
          <div className="premium-input-wrap">
            <label htmlFor="course-code">Course Code *</label>
            <input 
              id="course-code"
              name="code" 
              required 
              aria-required="true"
              aria-invalid={!!formErrors.code}
              aria-describedby={formErrors.code ? 'code-error' : undefined}
              placeholder="e.g. QMS-101" 
              value={code} 
              onChange={e => setCode(e.target.value.toUpperCase())}
              style={{ 
                textTransform: 'uppercase',
                borderColor: formErrors.code ? '#ef4444' : undefined,
                backgroundColor: formErrors.code ? '#fef2f2' : undefined
              }} 
            />
            {formErrors.code && (
              <span id="code-error" role="alert" style={{
                fontSize: '0.75rem',
                color: '#ef4444',
                marginTop: '0.25rem',
                display: 'block'
              }}>
                {formErrors.code}
              </span>
            )}
          </div>
          <div className="premium-input-wrap">
            <label htmlFor="course-category">Category</label>
            <input 
              id="course-category"
              name="category" 
              placeholder="Quality Management" 
              value={category}
              onChange={e => setCategory(e.target.value)}
            />
          </div>
        </div>
        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label htmlFor="course-title">Course Title *</label>
          <input 
            id="course-title"
            name="title" 
            required 
            aria-required="true"
            aria-invalid={!!formErrors.title}
            aria-describedby={formErrors.title ? 'title-error' : undefined}
            placeholder="Regulatory Affairs SOP Training" 
            value={title}
            onChange={e => setTitle(e.target.value)}
            style={{
              borderColor: formErrors.title ? '#ef4444' : undefined,
              backgroundColor: formErrors.title ? '#fef2f2' : undefined
            }}
          />
          {formErrors.title && (
            <span id="title-error" role="alert" style={{
              fontSize: '0.75rem',
              color: '#ef4444',
              marginTop: '0.25rem',
              display: 'block'
            }}>
              {formErrors.title}
            </span>
          )}
        </div>
        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label htmlFor="course-description">Description *</label>
          <textarea 
            id="course-description"
            name="description" 
            required 
            aria-required="true"
            aria-invalid={!!formErrors.description}
            aria-describedby={formErrors.description ? 'description-error' : undefined}
            rows={3} 
            placeholder="Explain the course objective and learning outcomes..."
            value={description}
            onChange={e => setDescription(e.target.value)}
            style={{
              borderColor: formErrors.description ? '#ef4444' : undefined,
              backgroundColor: formErrors.description ? '#fef2f2' : undefined
            }}
          />
          {formErrors.description && (
            <span id="description-error" role="alert" style={{
              fontSize: '0.75rem',
              color: '#ef4444',
              marginTop: '0.25rem',
              display: 'block'
            }}>
              {formErrors.description}
            </span>
          )}
        </div>

        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label htmlFor="course-objectives">Learning Objectives (One per line)</label>
          <textarea 
            id="course-objectives"
            name="objectives" 
            rows={3} 
            placeholder="e.g. Understand NAFDAC QMS compliance protocols&#10;Master SOP guidelines for regulatory affairs&#10;Pass in-training phase gates and post-test assessment"
            value={objectivesText}
            onChange={e => setObjectivesText(e.target.value)}
          />
          <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
            Enter key learning outcomes (one per line). These will be highlighted on the Course Landing & Preview Page.
          </p>
        </div>

        {/* Course Visibility */}
        <div style={{ marginTop: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
            Course Visibility &amp; Trainee Access
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
            <label style={{
              padding: '0.85rem 1rem',
              borderRadius: '8px',
              border: `1.5px solid ${visibility === 'PUBLIC' ? '#059669' : '#cbd5e1'}`,
              backgroundColor: visibility === 'PUBLIC' ? '#f0fdf4' : '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem'
            }}>
              <input
                type="radio"
                name="courseVisibilityRadio"
                value="PUBLIC"
                checked={visibility === 'PUBLIC'}
                onChange={() => setVisibility('PUBLIC')}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#065f46' }}>🌐 Public Course</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Open to all enrolled &amp; self-enrolling officers</div>
              </div>
            </label>
            <label style={{
              padding: '0.85rem 1rem',
              borderRadius: '8px',
              border: `1.5px solid ${visibility === 'PRIVATE' ? '#dc2626' : '#cbd5e1'}`,
              backgroundColor: visibility === 'PRIVATE' ? '#fef2f2' : '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem'
            }}>
              <input
                type="radio"
                name="courseVisibilityRadio"
                value="PRIVATE"
                checked={visibility === 'PRIVATE'}
                onChange={() => setVisibility('PRIVATE')}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#991b1b' }}>🔒 Private Course</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Restricted to assigned staff and invited trainees</div>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Step 2: Course Structure & Modules */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: 600, margin: 0 }}>
            Step 2: Course Structure & Modules ({moduleTitles.length} Modules)
          </h3>
          <button 
            type="button"
            onClick={handleAddModule}
            className="premium-btn-secondary"
            style={{ fontSize: '0.85rem', padding: '0.35rem 0.85rem' }}
          >
            + Add Another Module
          </button>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
          Define the modules in this course. Each module can contain lessons, readings, and an In-Training Quiz (Phase Gate).
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
          {moduleTitles.map((mTitle, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ flex: 1 }} className="premium-input-wrap">
                <label htmlFor={`mod-title-${idx}`}>Module {idx + 1} Title *</label>
                <input 
                  id={`mod-title-${idx}`}
                  name={`moduleTitle_${idx}`} 
                  required
                  value={mTitle}
                  onChange={e => handleModuleTitleChange(idx, e.target.value)}
                  placeholder={`Module ${idx + 1}: Title`} 
                />
              </div>
              {moduleTitles.length > 1 && (
                <button 
                  type="button"
                  onClick={() => handleRemoveModule(idx)}
                  style={{ marginTop: '1.25rem', background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: '6px', padding: '0.6rem 0.85rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        <h4 style={{ fontSize: '0.95rem', color: '#0f172a', fontWeight: 600, marginBottom: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem' }}>
          Module 1: Initial Lesson Content
        </h4>
        
        <div className="premium-input-wrap" style={{ marginBottom: '1.25rem' }}>
          <label htmlFor="lesson-title">First Lesson Title</label>
          <input 
            id="lesson-title"
            name="initialLessonTitle" 
            placeholder="Introduction & Learning Objectives" 
            value={initialLessonTitle}
            onChange={e => setInitialLessonTitle(e.target.value)}
          />
        </div>

        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label htmlFor="content-format">Content Format</label>
          <select 
            id="content-format"
            name="initialLessonType" 
            value={initialLessonType}
            onChange={e => {
              setInitialLessonType(e.target.value)
              setErrorMsg(null)
              setFormErrors(prev => ({ ...prev, streamEmbedUrl: '', resourceUrl: '' }))
            }}
            aria-describedby="format-help"
          >
            <option value="READING">📄 Reading text section</option>
            <option value="VIDEO">🎥 Microsoft Stream video</option>
            <option value="SLIDE_DECK">📊 PowerPoint or PDF Web Sections (Recommended)</option>
            <option value="DOCUMENT">📎 Reference document link</option>
          </select>
          <p id="format-help" style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
            Choose how you want to deliver your course content. Slide decks are automatically converted to interactive web sections.
          </p>
        </div>

        {/* Dynamic fields based on format selection */}
        {initialLessonType === 'READING' && (
          <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
            <label htmlFor="reading-content">Reading Content</label>
            <textarea 
              id="reading-content"
              name="initialLessonBody" 
              rows={4} 
              placeholder="Paste the reading content here. You can use basic HTML tags for formatting."
              value={initialLessonBody}
              onChange={e => setInitialLessonBody(e.target.value)}
              aria-required="true"
            />
          </div>
        )}

        {initialLessonType === 'SLIDE_DECK' && (
          <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* File Upload Selector */}
            <div className="premium-input-wrap">
              <label htmlFor="slide-deck-file" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span>Upload Presentation File (.PPTX, .PDF, or .DOCX)</span>
                <span style={{ fontSize: '0.75rem', color: '#0d83c2', fontWeight: 600 }}>🚀 Web-native Snap Slides</span>
              </label>
              <input 
                id="slide-deck-file"
                type="file" 
                accept=".ppt,.pptx,.pdf,.doc,.docx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                disabled={isPending || isUploading || isParsing}
                aria-required="true"
                aria-describedby="file-help"
                style={{
                  padding: '0.6rem',
                  border: '1px dashed #cbd5e1',
                  background: '#f8fafc',
                  borderRadius: '8px',
                  width: '100%',
                  cursor: isPending || isUploading || isParsing ? 'not-allowed' : 'pointer',
                  opacity: isPending || isUploading || isParsing ? 0.6 : 1
                }}
              />
              <p id="file-help" style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
                Maximum file size: {MAX_FILE_SIZE_MB}MB. Your presentation will be converted into interactive web sections.
              </p>
              {isParsing && (
                <div role="status" aria-live="polite" style={{ fontSize: '0.8rem', color: '#0d83c2', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid #e2e8f0', borderTopColor: '#0d83c2', borderRadius: '50%', animation: 'spin 1s linear infinite' }} aria-hidden="true" />
                  <span>Extracting slides & generating web sections...</span>
                </div>
              )}
              {parsedSections && (
                <div role="status" aria-live="polite" style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600, marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>Successfully parsed {parsedSections.length} sections from your presentation!</span>
                </div>
              )}
            </div>

            {/* Embed URL box as fallback */}
            <div className="premium-input-wrap">
              <label htmlFor="slide-deck-url">Or Paste Slide Deck / SharePoint URL</label>
              <input 
                id="slide-deck-url"
                name="initialStreamEmbedUrl" 
                type="text"
                placeholder="https://sharepoint.microsoft.com/... or paste <iframe> embed code" 
                value={initialStreamEmbedUrl}
                onChange={e => {
                  const val = e.target.value
                  const iframeMatch = val.match(/src=["']([^"']+)["']/i)?.[1]
                  setInitialStreamEmbedUrl(iframeMatch || val)
                }}
                aria-describedby="url-help"
              />
              <p id="url-help" style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
                Use this field if you prefer to link to an existing online presentation instead of uploading.
              </p>
            </div>

            {isUploading && (
              <div role="status" aria-live="polite" style={{ marginTop: '0.5rem' }}>
                <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }} aria-hidden="true">
                  <div style={{ height: '100%', background: '#10b981', width: `${uploadProgress}%`, transition: 'width 0.2s' }} />
                </div>
                <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', margin: 0 }}>
                  Uploading presentation: {uploadProgress}% complete
                </p>
              </div>
            )}
          </div>
        )}

        {initialLessonType === 'VIDEO' && (
          <div style={{ marginTop: '1.25rem' }}>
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
                <span>Upload Video File (.mp4, .webm, .mov) — Plays All in One Place</span>
              </label>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                Upload your downloaded MP4 file directly so it plays inside the Academy player without SharePoint login or browser blocks.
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
            </div>

            <div className="premium-input-wrap">
              <label htmlFor="resource-url">Or Video URL / Microsoft Stream Embed Link *</label>
              <input 
                id="resource-url"
                name="initialStreamEmbedUrl" 
                type="text"
                required
                aria-required="true"
                aria-invalid={!!formErrors.streamEmbedUrl}
                aria-describedby={formErrors.streamEmbedUrl ? 'url-error' : 'resource-help'}
                placeholder="/uploads/videos/... or https://..."
                value={initialStreamEmbedUrl}
                onChange={e => {
                  const val = e.target.value
                  const iframeMatch = val.match(/src=["']([^"']+)["']/i)?.[1]
                  setInitialStreamEmbedUrl(iframeMatch || val)
                }}
                style={{
                  background: initialStreamEmbedUrl.startsWith('/uploads/') ? '#f0fdf4' : '#ffffff',
                  borderColor: formErrors.streamEmbedUrl ? '#ef4444' : undefined,
                }}
              />
              <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.2rem', display: 'block' }}>
                {initialStreamEmbedUrl.startsWith('/uploads/') ? '✓ Local video file attached for in-page HTML5 playback.' : 'Paste an MP4 URL or Microsoft Stream embed link.'}
              </span>
              {formErrors.streamEmbedUrl && (
                <span id="url-error" role="alert" style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '0.25rem', display: 'block' }}>
                  {formErrors.streamEmbedUrl}
                </span>
              )}
            </div>
          </div>
        )}

        {initialLessonType === 'DOCUMENT' && (
          <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
            <label htmlFor="resource-url">📎 Document Reference URL *</label>
            <input 
              id="resource-url"
              name="initialStreamEmbedUrl" 
              type="text"
              required
              aria-required="true"
              aria-invalid={!!formErrors.resourceUrl}
              aria-describedby={formErrors.resourceUrl ? 'url-error' : 'resource-help'}
              placeholder="https://sharepoint.microsoft.com/document/..."
              value={initialStreamEmbedUrl}
              onChange={e => {
                const val = e.target.value
                const iframeMatch = val.match(/src=["']([^"']+)["']/i)?.[1]
                setInitialStreamEmbedUrl(iframeMatch || val)
              }}
              style={{
                borderColor: formErrors.resourceUrl ? '#ef4444' : undefined,
                backgroundColor: formErrors.resourceUrl ? '#fef2f2' : undefined
              }}
            />
            <p id="resource-help" style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
              Provide a link to a reference document stored in SharePoint or OneDrive.
            </p>
            {formErrors.resourceUrl && (
              <span id="url-error" role="alert" style={{
                fontSize: '0.75rem',
                color: '#ef4444',
                marginTop: '0.25rem',
                display: 'block'
              }}>
                {formErrors.resourceUrl}
              </span>
            )}
          </div>
        )}

        <div className="form-grid-2" style={{ marginTop: '1.25rem' }}>
          <div className="premium-input-wrap">
            <label htmlFor="duration">Estimated Duration (Minutes)</label>
            <input 
              id="duration"
              name="initialDurationMinutes" 
              type="number" 
              min="1"
              max="480"
              placeholder="15" 
              value={initialDurationMinutes}
              onChange={e => setInitialDurationMinutes(e.target.value)}
              aria-describedby="duration-help"
            />
            <p id="duration-help" style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
              Estimated time to complete this lesson. Helps learners plan their study time.
            </p>
          </div>
        </div>
      </div>

      {/* Step 3: Scheduled Live Class / Virtual Kickoff (Optional) */}
      <div style={{
        marginTop: '2.5rem',
        padding: '1.75rem',
        borderRadius: '12px',
        border: scheduleLiveSession ? '2px solid #0f5132' : '1px solid #cbd5e1',
        backgroundColor: scheduleLiveSession ? '#f8fafc' : '#ffffff',
        boxShadow: scheduleLiveSession ? '0 4px 16px rgba(15,81,50,0.06)' : 'none',
        transition: 'all 0.2s ease',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.4rem' }}>🎙️</span>
              <h3 style={{ fontSize: '1.1rem', margin: 0, color: '#0f172a', fontWeight: 700 }}>
                Step 3: Schedule Live Class / Virtual Kickoff (Optional)
              </h3>
            </div>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              Host an interactive kickoff, live webinar, or Q&amp;A session for trainees of this course.
            </p>
          </div>

          <label style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.6rem 1rem',
            borderRadius: '8px',
            backgroundColor: scheduleLiveSession ? '#ecfdf5' : '#f1f5f9',
            border: `1.5px solid ${scheduleLiveSession ? '#059669' : '#cbd5e1'}`,
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.88rem',
            color: scheduleLiveSession ? '#065f46' : '#475569',
          }}>
            <input
              type="checkbox"
              checked={scheduleLiveSession}
              onChange={(e) => setScheduleLiveSession(e.target.checked)}
              style={{ width: '18px', height: '18px', accentColor: '#0f5132' }}
            />
            <span>Include Live Webinar for this Course</span>
          </label>
        </div>

        {scheduleLiveSession && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="premium-input-wrap">
              <label htmlFor="live-title">Live Session Title *</label>
              <input
                id="live-title"
                placeholder={title ? `${title} - Live Kickoff & Masterclass` : 'e.g. Masterclass: QMS Protocols & Practical Implementation'}
                value={liveTitle}
                onChange={(e) => setLiveTitle(e.target.value)}
              />
              <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
                Defaults to &quot;{title || 'Course'} - Live Masterclass &amp; Kickoff&quot; if left empty.
              </span>
            </div>

            <div className="form-grid-2">
              <div className="premium-input-wrap">
                <label htmlFor="live-organizer">Lead Trainer / Host Name</label>
                <input
                  id="live-organizer"
                  placeholder="e.g. Pharm. Dr. A. Bello (QMS Lead)"
                  value={liveOrganizerName}
                  onChange={(e) => setLiveOrganizerName(e.target.value)}
                />
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-timezone">Timezone</label>
                <input
                  id="live-timezone"
                  value="Africa/Lagos (West Africa Time / GMT+1)"
                  disabled
                  style={{ backgroundColor: '#f1f5f9' }}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="premium-input-wrap">
                <label htmlFor="live-starts-at">Start Date &amp; Time *</label>
                <input
                  id="live-starts-at"
                  type="datetime-local"
                  required
                  value={liveStartsAt}
                  onChange={(e) => setLiveStartsAt(e.target.value)}
                />
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-ends-at">Expected End Time</label>
                <input
                  id="live-ends-at"
                  type="datetime-local"
                  value={liveEndsAt}
                  onChange={(e) => setLiveEndsAt(e.target.value)}
                />
              </div>
            </div>

            {/* Delivery Platform */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                Delivery Platform
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <label style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveDeliveryMode === 'WEBRTC' ? '#0f5132' : '#cbd5e1'}`,
                  backgroundColor: liveDeliveryMode === 'WEBRTC' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="WEBRTC"
                    checked={liveDeliveryMode === 'WEBRTC'}
                    onChange={() => setLiveDeliveryMode('WEBRTC')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>NAFDAC WebRTC Room</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Instant in-browser encrypted room (Jitsi)</div>
                  </div>
                </label>

                <label style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveDeliveryMode === 'TEAMS' ? '#0f5132' : '#cbd5e1'}`,
                  backgroundColor: liveDeliveryMode === 'TEAMS' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="TEAMS"
                    checked={liveDeliveryMode === 'TEAMS'}
                    onChange={() => setLiveDeliveryMode('TEAMS')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Microsoft Teams</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Official Gov Teams link</div>
                  </div>
                </label>

                <label style={{
                  padding: '0.85rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveDeliveryMode === 'STREAM' ? '#0f5132' : '#cbd5e1'}`,
                  backgroundColor: liveDeliveryMode === 'STREAM' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="deliveryMode"
                    value="STREAM"
                    checked={liveDeliveryMode === 'STREAM'}
                    onChange={() => setLiveDeliveryMode('STREAM')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Live Stream</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>YouTube / Vimeo broadcast</div>
                  </div>
                </label>
              </div>
            </div>

            {liveDeliveryMode === 'TEAMS' && (
              <div className="premium-input-wrap">
                <label htmlFor="teams-url">Microsoft Teams Meeting URL *</label>
                <input
                  id="teams-url"
                  placeholder="https://teams.microsoft.com/l/meetup-join/..."
                  value={liveTeamsJoinUrl}
                  onChange={(e) => setLiveTeamsJoinUrl(e.target.value)}
                />
              </div>
            )}

            {liveDeliveryMode === 'STREAM' && (
              <div className="premium-input-wrap">
                <label htmlFor="stream-url">Live Stream Broadcast URL *</label>
                <input
                  id="stream-url"
                  placeholder="https://www.youtube.com/watch?v=... or Vimeo URL"
                  value={liveStreamUrl}
                  onChange={(e) => setLiveStreamUrl(e.target.value)}
                />
              </div>
            )}

            {/* Live Session Visibility Mode */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                Live Session Audience &amp; Visibility *
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                <label style={{
                  padding: '1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveVisibility === 'PUBLIC' ? '#059669' : '#cbd5e1'}`,
                  backgroundColor: liveVisibility === 'PUBLIC' ? '#ecfdf5' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="liveVisibilityRadio"
                    value="PUBLIC"
                    checked={liveVisibility === 'PUBLIC'}
                    onChange={() => setLiveVisibility('PUBLIC')}
                    style={{ marginTop: '0.2rem' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#065f46' }}>🌐 Public (All Course Trainees)</div>
                    <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: '0.2rem', lineHeight: 1.4 }}>
                      Open to all officers. Appears directly on their Live schedule with immediate access.
                    </div>
                  </div>
                </label>

                <label style={{
                  padding: '1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveVisibility === 'PRIVATE' ? '#dc2626' : '#cbd5e1'}`,
                  backgroundColor: liveVisibility === 'PRIVATE' ? '#fef2f2' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="liveVisibilityRadio"
                    value="PRIVATE"
                    checked={liveVisibility === 'PRIVATE'}
                    onChange={() => setLiveVisibility('PRIVATE')}
                    style={{ marginTop: '0.2rem' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#991b1b' }}>🔒 Private (Passcode / Request Access)</div>
                    <div style={{ fontSize: '0.78rem', color: '#b91c1c', marginTop: '0.2rem', lineHeight: 1.4 }}>
                      Appears in Live schedule with 🔒 badge. Trainees must enter an invite code or click &quot;Request Access&quot; to join.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Targeted Staff Invites for Private Sessions */}
            {liveVisibility === 'PRIVATE' && (
              <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                {allStaff.length > 0 && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        Pre-approve Targeted Staff from Roster ({selectedStaffIds.length} selected)
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={handleSelectAllFilteredStaff}
                          style={{ fontSize: '0.75rem', color: '#0f5132', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '4px', padding: '0.2rem 0.5rem', cursor: 'pointer', fontWeight: 600 }}
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={handleDeselectAllStaff}
                          style={{ fontSize: '0.75rem', color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '4px', padding: '0.2rem 0.5rem', cursor: 'pointer', fontWeight: 600 }}
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <input
                      placeholder="Search staff by name, email, or department..."
                      value={staffSearchQuery}
                      onChange={(e) => setStaffSearchQuery(e.target.value)}
                      style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', marginBottom: '0.5rem' }}
                    />

                    <div style={{ maxHeight: '140px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.5rem', background: '#fff', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.35rem' }}>
                      {filteredStaff.map((staff) => (
                        <label key={staff.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#334155', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={selectedStaffIds.includes(staff.id)}
                            onChange={() => handleToggleStaff(staff.id)}
                          />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {staff.name} {staff.department ? `(${staff.department})` : ''}
                          </span>
                        </label>
                      ))}
                    </div>
                  </>
                )}

                <div style={{ marginTop: allStaff.length > 0 ? '1rem' : '0', paddingTop: allStaff.length > 0 ? '0.85rem' : '0', borderTop: allStaff.length > 0 ? '1px solid #e2e8f0' : 'none' }}>
                  <label htmlFor="manual-emails" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                    Invite Staff by Email Address (Including People Yet to Log In)
                  </label>
                  <textarea
                    id="manual-emails"
                    rows={2}
                    placeholder="Enter email addresses separated by commas or newlines, e.g.:&#10;new.officer@nafdac.gov.ng, inspector.bello@nafdac.gov.ng"
                    value={liveManualEmails}
                    onChange={(e) => setLiveManualEmails(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <div style={{ marginTop: '0.45rem', padding: '0.6rem 0.85rem', backgroundColor: '#eff6ff', borderRadius: '6px', border: '1px solid #bfdbfe', fontSize: '0.78rem', color: '#1e40af', lineHeight: 1.45 }}>
                    ✉️ <strong>Automated Dual-Template Dispatch:</strong> Active officers receive an instant session invite pass with direct classroom link. Staff who have <em>not logged in yet</em> automatically receive an onboarding email with step-by-step account activation and their private passcode.
                  </div>
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <div className="premium-input-wrap">
                <label htmlFor="live-attendance-code">Attendance Code (For ISO Signing)</label>
                <input
                  id="live-attendance-code"
                  placeholder="Leave blank to auto-generate"
                  value={liveAttendanceCode}
                  onChange={(e) => setLiveAttendanceCode(e.target.value.toUpperCase())}
                  style={{ textTransform: 'uppercase' }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.2rem', display: 'block' }}>
                  Announced during session to verify attendance for certification
                </span>
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-max-participants">Participant Limit (Optional)</label>
                <input
                  id="live-max-participants"
                  type="number"
                  min="1"
                  placeholder="Unlimited if empty"
                  value={liveMaxParticipants}
                  onChange={(e) => setLiveMaxParticipants(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Submit Section */}
      <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem', alignItems: 'center' }}>
        <button 
          type="button"
          onClick={() => window.history.back()}
          disabled={isPending || isUploading || isParsing}
          className="premium-btn-secondary"
          style={{ padding: '0.8rem 2rem', fontSize: '1rem' }}
        >
          Cancel
        </button>
        <button 
          type="submit" 
          disabled={isPending || isUploading || isParsing}
          className="premium-btn-primary" 
          aria-busy={isPending || isUploading || isParsing}
          style={{ 
            padding: '0.8rem 2.5rem', 
            fontSize: '1.05rem', 
            justifyContent: 'center',
            opacity: (isPending || isUploading || isParsing) ? 0.7 : 1,
            cursor: (isPending || isUploading || isParsing) ? 'not-allowed' : 'pointer'
          }}
        >
          {(isUploading || isParsing) && (
            <span style={{ 
              display: 'inline-block', 
              width: '16px', 
              height: '16px', 
              border: '2px solid rgba(255,255,255,0.3)', 
              borderTopColor: '#fff', 
              borderRadius: '50%', 
              animation: 'spin 1s linear infinite',
              marginRight: '0.5rem'
            }} aria-hidden="true" />
          )}
          {isUploading ? 'Uploading Presentation...' : isParsing ? 'Processing File...' : isPending ? 'Creating Course & Live Session...' : scheduleLiveSession ? '✨ Create Course & Schedule Live Session' : '✨ Create Course Draft'}
        </button>
      </div>
    </form>
  )
}
