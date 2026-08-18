'use client'

import { useState, useTransition, useCallback } from 'react'

// Constants for validation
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
import { createCourseAction } from '@/modules/admin/actions'
import { parsePresentation } from '@/lib/presentation-parser'
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { app } from '@/lib/firebase'

export function CreateCourseFormClient() {
  const [isPending, startTransition] = useTransition()

  // Form states
  const [code, setCode] = useState('')
  const [category, setCategory] = useState('Quality Management')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [initialModuleTitle, setInitialModuleTitle] = useState('Course Introduction')
  const [initialLessonTitle, setInitialLessonTitle] = useState('Introduction & Objectives')
  const [initialLessonType, setInitialLessonType] = useState('READING')
  const [initialLessonBody, setInitialLessonBody] = useState('')
  const [initialStreamEmbedUrl, setInitialStreamEmbedUrl] = useState('')
  const [initialDurationMinutes, setInitialDurationMinutes] = useState('15')

  // Presentation parsing and uploading states
  const [presentationFile, setPresentationFile] = useState<File | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [parsedSections, setParsedSections] = useState<any[] | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setPresentationFile(file)
    setParsedSections(null)
    setErrorMsg(null)

    if (file) {
      setIsParsing(true)
      try {
        const sections = await parsePresentation(file)
        setParsedSections(sections)
        // Auto-fill titles if they are generic
        if (!title || title === '') {
          setTitle(file.name.replace(/\.[^/.]+$/, ""))
        }
        if (!initialLessonTitle || initialLessonTitle === 'Introduction & Objectives') {
          if (sections.length > 0 && sections[0].title !== 'Slide 1' && sections[0].title !== 'Page 1') {
            setInitialLessonTitle(sections[0].title)
          } else {
            setInitialLessonTitle(file.name.replace(/\.[^/.]+$/, ""))
          }
        }
      } catch (err) {
        console.error('File parsing during initialization failed:', err)
        setErrorMsg('Could not parse presentation into web sections. The file will be uploaded as a standard document fallback.')
      }
      setIsParsing(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !title.trim() || !description.trim()) {
      alert('Please fill out all required course fields.')
      return
    }

    let finalSlideDeckUrl = initialStreamEmbedUrl
    let finalContentBody = initialLessonBody

    // If presentation is selected for slide deck parsing
    if (initialLessonType === 'SLIDE_DECK' && presentationFile) {
      setIsUploading(true)
      setErrorMsg(null)
      try {
        const storage = getStorage(app)
        // We use a unique course folder since we don't have the courseId yet, we can group under 'new_courses'
        const storageRef = ref(storage, `courses/new_courses/presentations/${Date.now()}_${presentationFile.name}`)
        
        const uploadPromise = new Promise<string>((resolve, reject) => {
          const uploadTask = uploadBytesResumable(storageRef, presentationFile)
          uploadTask.on('state_changed', 
            (snapshot) => {
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
              setUploadProgress(Math.round(progress))
            },
            (err) => reject(err),
            async () => {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref)
              resolve(downloadURL)
            }
          )
        })

        finalSlideDeckUrl = await uploadPromise
        if (parsedSections) {
          finalContentBody = JSON.stringify(parsedSections)
        }
      } catch (err) {
        console.error('Upload failed:', err)
        setErrorMsg('Failed to upload presentation file. Please try again.')
        setIsUploading(false)
        return
      }
      setIsUploading(false)
    }

    startTransition(async () => {
      try {
        const formData = new FormData()
        formData.append('code', code)
        formData.append('category', category)
        formData.append('title', title)
        formData.append('description', description)
        formData.append('initialModuleTitle', initialModuleTitle)
        formData.append('initialLessonTitle', initialLessonTitle)
        formData.append('initialLessonType', initialLessonType)
        formData.append('initialDurationMinutes', initialDurationMinutes)

        if (initialLessonType === 'READING') {
          formData.append('initialLessonBody', finalContentBody)
        } else if (initialLessonType === 'SLIDE_DECK') {
          formData.append('initialSlideDeckUrl', finalSlideDeckUrl)
          formData.append('initialLessonBody', finalContentBody)
        } else if (initialLessonType === 'VIDEO') {
          formData.append('initialStreamEmbedUrl', finalSlideDeckUrl)
        } else if (initialLessonType === 'DOCUMENT') {
          formData.append('initialResourceUrl', finalSlideDeckUrl)
        }

        await createCourseAction(formData)
      } catch (err) {
        alert('Failed to create course. Please verify if the Course Code is unique.')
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
      </div>

      {/* Step 2: Initial Content */}
      <div>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a', fontWeight: 600 }}>
          Step 2: Initial Content
        </h3>
        
        <div className="form-grid-2">
          <div className="premium-input-wrap">
            <label htmlFor="module-title">First Module Title</label>
            <input 
              id="module-title"
              name="initialModuleTitle" 
              placeholder="Course Introduction" 
              value={initialModuleTitle}
              onChange={e => setInitialModuleTitle(e.target.value)}
            />
          </div>
          <div className="premium-input-wrap">
            <label htmlFor="lesson-title">First Lesson Title</label>
            <input 
              id="lesson-title"
              name="initialLessonTitle" 
              placeholder="Introduction & Objectives" 
              value={initialLessonTitle}
              onChange={e => setInitialLessonTitle(e.target.value)}
            />
          </div>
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
                type="url"
                placeholder="https://sharepoint.microsoft.com/..." 
                value={initialStreamEmbedUrl}
                onChange={e => setInitialStreamEmbedUrl(e.target.value)}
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

        {(initialLessonType === 'VIDEO' || initialLessonType === 'DOCUMENT') && (
          <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
            <label htmlFor="resource-url">
              {initialLessonType === 'VIDEO' ? '🎥 Microsoft Stream Embed URL' : '📎 Document Reference URL'} *
            </label>
            <input 
              id="resource-url"
              name="initialStreamEmbedUrl" 
              type="url"
              required
              aria-required="true"
              aria-invalid={!!formErrors.streamEmbedUrl || !!formErrors.resourceUrl}
              aria-describedby={(formErrors.streamEmbedUrl || formErrors.resourceUrl) ? 'url-error' : 'resource-help'}
              placeholder={initialLessonType === 'VIDEO' ? "https://stream.microsoft.com/embed/..." : "https://sharepoint.microsoft.com/document/..."}
              value={initialStreamEmbedUrl}
              onChange={e => setInitialStreamEmbedUrl(e.target.value)}
              style={{
                borderColor: (formErrors.streamEmbedUrl || formErrors.resourceUrl) ? '#ef4444' : undefined,
                backgroundColor: (formErrors.streamEmbedUrl || formErrors.resourceUrl) ? '#fef2f2' : undefined
              }}
            />
            <p id="resource-help" style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
              {initialLessonType === 'VIDEO' 
                ? 'Get the embed URL from Microsoft Stream for your training video.' 
                : 'Provide a link to a reference document stored in SharePoint or OneDrive.'}
            </p>
            {(formErrors.streamEmbedUrl || formErrors.resourceUrl) && (
              <span id="url-error" role="alert" style={{
                fontSize: '0.75rem',
                color: '#ef4444',
                marginTop: '0.25rem',
                display: 'block'
              }}>
                {formErrors.streamEmbedUrl || formErrors.resourceUrl}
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
          {isUploading ? 'Uploading Presentation...' : isParsing ? 'Processing File...' : isPending ? 'Creating Course...' : '✨ Create Course Draft'}
        </button>
      </div>
    </form>
  )
}
