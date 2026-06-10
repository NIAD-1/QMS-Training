'use client'

import { useState } from 'react'
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { app } from '@/lib/firebase'
import { createLessonAction } from '@/modules/admin/actions'

export function PPTUploadClient({ courseId, moduleId }: { courseId: string, moduleId: string }) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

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
          
          // Now call the server action to save the lesson
          const formData = new FormData()
          formData.append('title', title)
          formData.append('lessonType', 'SLIDE_DECK')
          formData.append('slideDeckUrl', downloadURL)
          
          await createLessonAction(courseId, moduleId, formData)
          
          // Reset
          setFile(null)
          setTitle('')
          setIsUploading(false)
          setProgress(0)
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
        <label>Upload Slide Deck (.PPTX or .PDF File)</label>
        <input 
          type="file" 
          accept=".ppt,.pptx,.pdf,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          required
          onChange={e => setFile(e.target.files?.[0] || null)}
          disabled={isUploading}
          style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px' }}
        />
      </div>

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
        disabled={isUploading || !file || !title}
      >
        {isUploading ? 'Uploading & Processing...' : 'Upload Slide Deck'}
      </button>
    </form>
  )
}
