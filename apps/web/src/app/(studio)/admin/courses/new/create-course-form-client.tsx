'use client'

import { useState, useTransition } from 'react'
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
    <form onSubmit={handleSubmit} className="premium-glass-form">
      {/* Step 1: Course Identity */}
      <div style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid #eaeaea' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a', fontWeight: 600 }}>
          Step 1: Course Identity
        </h3>
        <div className="form-grid-2">
          <div className="premium-input-wrap">
            <label>Course Code</label>
            <input 
              name="code" 
              required 
              placeholder="e.g. QMS-101" 
              value={code} 
              onChange={e => setCode(e.target.value.toUpperCase())}
              style={{ textTransform: 'uppercase' }} 
            />
          </div>
          <div className="premium-input-wrap">
            <label>Category</label>
            <input 
              name="category" 
              placeholder="Quality Management" 
              value={category}
              onChange={e => setCategory(e.target.value)}
            />
          </div>
        </div>
        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label>Course Title</label>
          <input 
            name="title" 
            required 
            placeholder="Regulatory Affairs SOP Training" 
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>
        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label>Description</label>
          <textarea 
            name="description" 
            required 
            rows={3} 
            placeholder="Explain the course objective..."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>
      </div>

      {/* Step 2: Initial Content */}
      <div>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a', fontWeight: 600 }}>
          Step 2: Initial Content
        </h3>
        
        <div className="form-grid-2">
          <div className="premium-input-wrap">
            <label>First Module Title</label>
            <input 
              name="initialModuleTitle" 
              placeholder="Course Introduction" 
              value={initialModuleTitle}
              onChange={e => setInitialModuleTitle(e.target.value)}
            />
          </div>
          <div className="premium-input-wrap">
            <label>First Lesson Title</label>
            <input 
              name="initialLessonTitle" 
              placeholder="Introduction & Objectives" 
              value={initialLessonTitle}
              onChange={e => setInitialLessonTitle(e.target.value)}
            />
          </div>
        </div>

        <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
          <label>Content Format</label>
          <select 
            name="initialLessonType" 
            value={initialLessonType}
            onChange={e => {
              setInitialLessonType(e.target.value)
              setErrorMsg(null)
            }}
          >
            <option value="READING">Reading text section</option>
            <option value="VIDEO">Microsoft Stream video</option>
            <option value="SLIDE_DECK">PowerPoint or PDF Web Sections (Recommended)</option>
            <option value="DOCUMENT">Reference document link</option>
          </select>
        </div>

        {/* Dynamic fields based on format selection */}
        {initialLessonType === 'READING' && (
          <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
            <label>Reading Content</label>
            <textarea 
              name="initialLessonBody" 
              rows={4} 
              placeholder="Paste the reading content here..."
              value={initialLessonBody}
              onChange={e => setInitialLessonBody(e.target.value)}
            />
          </div>
        )}

        {initialLessonType === 'SLIDE_DECK' && (
          <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* File Upload Selector */}
            <div className="premium-input-wrap">
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Upload Presentation File (.PPTX, .PDF, or .DOCX)</span>
                <span style={{ fontSize: '0.75rem', color: '#0d83c2', fontWeight: 600 }}>Web-native Snap Slides</span>
              </label>
              <input 
                type="file" 
                accept=".ppt,.pptx,.pdf,.doc,.docx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                disabled={isPending || isUploading}
                style={{
                  padding: '0.6rem',
                  border: '1px dashed #cbd5e1',
                  background: '#f8fafc',
                  borderRadius: '8px',
                  width: '100%',
                  cursor: 'pointer'
                }}
              />
              {isParsing && (
                <p style={{ fontSize: '0.8rem', color: '#0d83c2', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid #e2e8f0', borderTopColor: '#0d83c2', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  Extracting slides & generating web sections...
                </p>
              )}
              {parsedSections && (
                <p style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600, marginTop: '0.5rem' }}>
                  ✓ Successfully parsed {parsedSections.length} sections from file!
                </p>
              )}
              {errorMsg && (
                <p style={{ fontSize: '0.8rem', color: '#ef4444', marginTop: '0.5rem' }}>
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Embed URL box as fallback */}
            <div className="premium-input-wrap">
              <label>Or Paste Slide Deck / SharePoint URL</label>
              <input 
                name="initialStreamEmbedUrl" 
                placeholder="https://..." 
                value={initialStreamEmbedUrl}
                onChange={e => setInitialStreamEmbedUrl(e.target.value)}
              />
            </div>

            {isUploading && (
              <div style={{ marginTop: '0.5rem' }}>
                <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', background: '#10b981', width: `${uploadProgress}%`, transition: 'width 0.2s' }} />
                </div>
                <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', margin: 0 }}>
                  Uploading file: {uploadProgress}%
                </p>
              </div>
            )}
          </div>
        )}

        {(initialLessonType === 'VIDEO' || initialLessonType === 'DOCUMENT') && (
          <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
            <label>{initialLessonType === 'VIDEO' ? 'Microsoft Stream Embed URL' : 'Document Reference URL'}</label>
            <input 
              name="initialStreamEmbedUrl" 
              required
              placeholder="Paste link or embed code here..." 
              value={initialStreamEmbedUrl}
              onChange={e => setInitialStreamEmbedUrl(e.target.value)}
            />
          </div>
        )}

        <div className="form-grid-2" style={{ marginTop: '1.25rem' }}>
          <div className="premium-input-wrap">
            <label>Duration (Minutes)</label>
            <input 
              name="initialDurationMinutes" 
              type="number" 
              min="0" 
              placeholder="15" 
              value={initialDurationMinutes}
              onChange={e => setInitialDurationMinutes(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Submit Section */}
      <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'flex-end' }}>
        <button 
          type="submit" 
          disabled={isPending || isUploading || isParsing}
          className="premium-btn-primary" 
          style={{ padding: '0.8rem 2.5rem', fontSize: '1.05rem', justifyContent: 'center' }}
        >
          {isUploading ? 'Uploading Deck...' : isPending ? 'Creating Course...' : 'Create Course Draft'}
        </button>
      </div>
    </form>
  )
}
