'use client'

import { useState } from 'react'
import { createLessonAction } from '@/modules/admin/actions'

type Props = {
  courseId: string
  moduleId: string
  modules?: Array<{ id: string; title: string }>
}

export function PPTUploadClient({ courseId, moduleId, modules }: Props) {
  const [selectedModuleId, setSelectedModuleId] = useState(moduleId)
  const [title, setTitle] = useState('')
  const [slideDeckUrl, setSlideDeckUrl] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !slideDeckUrl) return

    setIsPending(true)
    setErrorMsg(null)

    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('title', title)
      formData.append('lessonType', 'SLIDE_DECK')
      formData.append('slideDeckUrl', slideDeckUrl)
      
      await createLessonAction(courseId, selectedModuleId, formData)
      
      setTitle('')
      setSlideDeckUrl('')
    } catch (err) {
      console.error(err)
      setErrorMsg('Failed to add presentation link.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {modules && modules.length > 1 && (
        <div className="premium-input-wrap" style={{ marginBottom: '1rem' }}>
          <label>Target Module *</label>
          <select 
            value={selectedModuleId} 
            onChange={e => setSelectedModuleId(e.target.value)}
            disabled={isPending}
          >
            {modules.map((m, idx) => (
              <option key={m.id} value={m.id}>
                Module {idx + 1}: {m.title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="premium-input-wrap">
        <label>Lesson Title</label>
        <input 
          required 
          placeholder="e.g., QMS Training Slide Deck" 
          value={title}
          onChange={e => setTitle(e.target.value)}
          disabled={isPending}
        />
      </div>
      <div className="premium-input-wrap" style={{ marginTop: '1rem' }}>
        <label>SharePoint / OneDrive Slide Deck Embed URL</label>
        <input 
          type="url"
          required
          placeholder="https://nafdacng.sharepoint.com/..."
          value={slideDeckUrl}
          onChange={e => setSlideDeckUrl(e.target.value)}
          disabled={isPending}
          style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px' }}
        />
        <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
          Paste the SharePoint embed link or document URL for this presentation.
        </p>
      </div>

      {errorMsg && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '1rem' }}>{errorMsg}</p>}

      <button 
        type="submit" 
        className="premium-btn-primary" 
        style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
        disabled={isPending || !slideDeckUrl || !title}
      >
        {isPending ? 'Adding Link…' : 'Add Presentation Lesson'}
      </button>
    </form>
  )
}
