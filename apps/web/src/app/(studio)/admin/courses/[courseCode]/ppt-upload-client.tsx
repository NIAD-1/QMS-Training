'use client'

import { useState } from 'react'
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { app } from '@/lib/firebase'
import { createLessonAction } from '@/modules/admin/actions'
import { parsePresentation, type ContentSection } from '@/lib/presentation-parser'

export function PPTUploadClient({ courseId, moduleId }: { courseId: string, moduleId: string }) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [parsedSections, setParsedSections] = useState<ContentSection[] | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null
    setFile(selectedFile)
    setParsedSections(null)
    setErrorMsg(null)

    if (selectedFile) {
      setIsParsing(true)
      try {
        const sections = await parsePresentation(selectedFile)
        setParsedSections(sections)
        // Auto-set title from first section if empty
        if (!title && sections.length > 0 && sections[0].title !== 'Slide 1' && sections[0].title !== 'Page 1') {
          setTitle(sections[0].title)
        }
      } catch (err) {
        console.error('Parsing failed:', err)
        setErrorMsg('Could not parse the file. It will be uploaded as-is.')
      }
      setIsParsing(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file || !title) return

    setIsUploading(true)
    setErrorMsg(null)

    try {
      const storage = getStorage(app)
      const storageRef = ref(storage, `courses/${courseId}/presentations/${Date.now()}_${file.name}`)
      
      const uploadTask = uploadBytesResumable(storageRef, file)

      uploadTask.on('state_changed', 
        (snapshot) => {
          const p = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          setProgress(Math.round(p))
        }, 
        (error) => {
          console.error(error)
          setErrorMsg('Upload failed. Please try again.')
          setIsUploading(false)
        }, 
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref)
          
          const formData = new FormData()
          formData.append('title', title)
          formData.append('lessonType', 'SLIDE_DECK')
          formData.append('slideDeckUrl', downloadURL)
          
          // If we have parsed sections, store them in contentBody as JSON
          if (parsedSections && parsedSections.length > 0) {
            formData.append('contentBody', JSON.stringify(parsedSections))
          }
          
          await createLessonAction(courseId, moduleId, formData)
          
          // Reset
          setFile(null)
          setTitle('')
          setIsUploading(false)
          setProgress(0)
          setParsedSections(null)
        }
      )

    } catch (err) {
      console.error(err)
      setErrorMsg('An error occurred during upload.')
      setIsUploading(false)
    }
  }

  return (
    <form onSubmit={handleUpload}>
      <div className="premium-input-wrap">
        <label>Lesson Title</label>
        <input 
          required 
          placeholder="e.g., Q1 All Hands Presentation" 
          value={title}
          onChange={e => setTitle(e.target.value)}
          disabled={isUploading}
        />
      </div>
      <div className="premium-input-wrap" style={{ marginTop: '1rem' }}>
        <label>Upload Presentation (.PPTX, .PDF, or .DOCX)</label>
        <input 
          type="file" 
          accept=".ppt,.pptx,.pdf,.doc,.docx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          required
          onChange={handleFileChange}
          disabled={isUploading}
          style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px' }}
        />
      </div>

      {/* Parsing indicator */}
      {isParsing && (
        <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '20px', height: '20px', border: '2px solid #e2e8f0',
            borderTopColor: '#0d83c2', borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>Parsing file into sections...</p>
        </div>
      )}

      {/* Parsed sections preview */}
      {parsedSections && parsedSections.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            marginBottom: '0.75rem'
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
            <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#059669', margin: 0 }}>
              {parsedSections.length} sections extracted
            </p>
          </div>
          <div style={{
            maxHeight: '200px', overflowY: 'auto',
            border: '1px solid #e2e8f0', borderRadius: '8px',
            background: '#f8fafc'
          }}>
            {parsedSections.map((s, i) => (
              <div key={i} style={{
                padding: '0.5rem 0.75rem',
                borderBottom: i < parsedSections.length - 1 ? '1px solid #e2e8f0' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    fontSize: '0.7rem', fontWeight: 700, color: '#0d83c2',
                    background: 'rgba(13,131,194,0.08)', padding: '0.15rem 0.4rem',
                    borderRadius: '8px', minWidth: '24px', textAlign: 'center'
                  }}>{i + 1}</span>
                  <span style={{ fontSize: '0.85rem', color: '#334155', fontWeight: 500 }}>{s.title}</span>
                  <span style={{ fontSize: '0.7rem', color: s.body ? '#059669' : '#ef4444', marginLeft: 'auto', fontWeight: 600 }}>
                    {s.body ? '✓ has content' : '○ title only'}
                  </span>
                </div>
                {s.body && (
                  <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0 2rem', lineHeight: 1.4 }}>
                    {s.body.replace(/<[^>]*>/g, ' ').substring(0, 120)}{s.body.length > 120 ? '…' : ''}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {isUploading && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ height: '100%', background: '#10b981', width: `${progress}%`, transition: 'width 0.2s' }} />
          </div>
          <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.25rem' }}>Uploading: {progress}%</p>
        </div>
      )}

      {errorMsg && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '1rem' }}>{errorMsg}</p>}

      <button 
        type="submit" 
        className="premium-btn-primary" 
        style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
        disabled={isUploading || isParsing || !file || !title}
      >
        {isUploading ? 'Uploading & Processing...' : isParsing ? 'Parsing...' : parsedSections ? `Upload & Create ${parsedSections.length} Sections` : 'Upload Slide Deck'}
      </button>
    </form>
  )
}
