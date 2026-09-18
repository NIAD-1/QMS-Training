'use client'

import { useState } from 'react'
import { createLessonAction } from '@/modules/admin/actions'

type Props = {
  courseId: string
  moduleId: string
  modules?: Array<{ id: string; title: string }>
}

const SAMPLE_SOP_SECTIONS = [
  {
    order: 0,
    title: "1. Scope & 45-Day Public Comment Window",
    badge: "REGULATORY TIMELINE",
    body: "<ul><li>Stakeholders meetings on a concerned set of Regulations are held <strong>after the 45-day public comment period</strong>.</li><li>All public comments, inputs, and memoranda must be aggregated by the RAC Secretariat prior to scheduling the stakeholder dialogue.</li></ul>",
    takeaway: "The 45-day public comment period must fully elapse before convening stakeholder sessions.",
    bgColor: "#f8fafc",
    layout: "default",
    animation: "fade-up"
  },
  {
    order: 1,
    title: "2. Director General Leadership & Oversight",
    badge: "GOVERNANCE & LEADERSHIP",
    body: "<p>The <strong>Director General (DG)</strong> is responsible for the overall adherence to the provisions of this SOP and shall personally preside over Stakeholders Engagement sessions.</p><p>Where designated, leadership adheres strictly to statutory quality protocols established by the Quality Management System Directorate.</p>",
    takeaway: "The Director General maintains executive leadership and adherence to this SOP.",
    bgColor: "#ffffff",
    layout: "default",
    animation: "fade-up"
  },
  {
    order: 2,
    title: "3. Notice of Meeting Timelines",
    badge: "SECRETARIAT PROTOCOL",
    body: "<ul><li>The <strong>RAC Secretariat</strong> is mandated to send out formal notices of meeting by official email at least <strong>10 days</strong> before the scheduled meeting.</li><li>All required working documents and draft regulations must be attached to the meeting dispatch.</li></ul>",
    takeaway: "Meeting notices must be dispatched at least 10 days in advance.",
    bgColor: "#f8fafc",
    layout: "default",
    animation: "fade-up"
  },
  {
    order: 3,
    title: "4. Attendance & Compliance Registration",
    badge: "COMPLIANCE EVIDENCE",
    body: "<p><strong>Mandatory Requirement:</strong> All attendees shall fill the online attendance register by completing the official link provided in the meeting dispatch.</p><p>Attendance records serve as primary evidence for QMS audit inspections and stakeholder consultation records.</p>",
    takeaway: "Every participant must complete the online attendance register.",
    bgColor: "#ffffff",
    layout: "default",
    animation: "fade-up"
  }
]

export function PPTUploadClient({ courseId, moduleId, modules }: Props) {
  const [selectedModuleId, setSelectedModuleId] = useState(moduleId)
  const [mode, setMode] = useState<'LINK' | 'SCROLLY'>('LINK')
  const [title, setTitle] = useState('')
  const [slideDeckUrl, setSlideDeckUrl] = useState('')
  const [scrollyJson, setScrollyJson] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const parsedSectionCount = (() => {
    if (!scrollyJson.trim()) return 0
    try {
      const parsed = JSON.parse(scrollyJson)
      return Array.isArray(parsed) ? parsed.length : 0
    } catch {
      return -1 // Invalid JSON
    }
  })()

  const handleLoadSample = () => {
    if (!title) setTitle('SOP Regulations: Stakeholders Engagement Presentation')
    setScrollyJson(JSON.stringify(SAMPLE_SOP_SECTIONS, null, 2))
    setErrorMsg(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title) return

    if (mode === 'LINK' && !slideDeckUrl) {
      setErrorMsg('Please enter a valid presentation URL.')
      return
    }

    if (mode === 'SCROLLY') {
      if (parsedSectionCount <= 0) {
        setErrorMsg('Please enter valid JSON sections array (or click "Load SOP Sample Template").')
        return
      }
    }

    setIsPending(true)
    setErrorMsg(null)

    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('title', title)
      formData.append('lessonType', 'SLIDE_DECK')

      if (mode === 'LINK') {
        formData.append('slideDeckUrl', slideDeckUrl)
      } else {
        formData.append('contentBody', scrollyJson.trim())
        if (slideDeckUrl) {
          formData.append('slideDeckUrl', slideDeckUrl)
        }
      }

      await createLessonAction(courseId, selectedModuleId, formData)

      setTitle('')
      setSlideDeckUrl('')
      setScrollyJson('')
    } catch (err) {
      console.error(err)
      setErrorMsg('Failed to create presentation lesson.')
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

      {/* Presentation Mode Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', backgroundColor: '#f1f5f9', padding: '0.3rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => { setMode('LINK'); setErrorMsg(null) }}
          style={{
            padding: '0.5rem',
            borderRadius: '6px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'LINK' ? '#ffffff' : 'transparent',
            color: mode === 'LINK' ? '#0f172a' : '#64748b',
            boxShadow: mode === 'LINK' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
          }}
        >
          📁 PowerPoint Link / Embed
        </button>
        <button
          type="button"
          onClick={() => { setMode('SCROLLY'); setErrorMsg(null) }}
          style={{
            padding: '0.5rem',
            borderRadius: '6px',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'SCROLLY' ? '#0f5132' : 'transparent',
            color: mode === 'SCROLLY' ? '#ffffff' : '#64748b',
            boxShadow: mode === 'SCROLLY' ? '0 1px 3px rgba(15,81,50,0.2)' : 'none',
          }}
        >
          ✨ Interactive Scrolly Deck (AI / Web)
        </button>
      </div>

      <div className="premium-input-wrap">
        <label>Lesson Title *</label>
        <input 
          required 
          placeholder="e.g., Stakeholders Engagement Standard Operating Procedure" 
          value={title}
          onChange={e => setTitle(e.target.value)}
          disabled={isPending}
        />
      </div>

      {mode === 'LINK' ? (
        <div className="premium-input-wrap" style={{ marginTop: '1rem' }}>
          <label>SharePoint / OneDrive Slide Deck Embed URL *</label>
          <input 
            type="url"
            required
            placeholder="https://nafdacng.sharepoint.com/..."
            value={slideDeckUrl}
            onChange={e => setSlideDeckUrl(e.target.value)}
            disabled={isPending}
            style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px', width: '100%' }}
          />
          <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
            Paste the SharePoint embed link, OneDrive view link, or PowerPoint URL.
          </p>
        </div>
      ) : (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
              Scrollytelling Sections JSON (From ChatGPT / Claude) *
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              style={{
                background: '#eaf5ee',
                border: '1px solid #bbf7d0',
                color: '#0f5132',
                fontSize: '0.74rem',
                fontWeight: 700,
                borderRadius: '6px',
                padding: '0.25rem 0.6rem',
                cursor: 'pointer',
              }}
            >
              📋 Load SOP Sample Template
            </button>
          </div>

          <textarea
            required
            rows={8}
            placeholder={`Paste the JSON array generated by ChatGPT/Claude, e.g.:\n[\n  {\n    "order": 0,\n    "title": "Scope & Comment Window",\n    "badge": "TIMELINE",\n    "body": "<ul><li>Held after 45-day comment period</li></ul>",\n    "takeaway": "45 days is mandatory."\n  }\n]`}
            value={scrollyJson}
            onChange={e => setScrollyJson(e.target.value)}
            disabled={isPending}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '8px',
              border: parsedSectionCount === -1 ? '1px solid #ef4444' : '1px solid #cbd5e1',
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              lineHeight: 1.4,
              backgroundColor: '#f8fafc',
              color: '#0f172a',
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem' }}>
            <span style={{ fontSize: '0.75rem', color: parsedSectionCount > 0 ? '#059669' : parsedSectionCount === -1 ? '#ef4444' : '#64748b', fontWeight: 600 }}>
              {parsedSectionCount > 0 ? `✓ ${parsedSectionCount} valid sections detected` : parsedSectionCount === -1 ? '✗ Invalid JSON syntax' : 'Paste JSON array from ChatGPT'}
            </span>
          </div>

          <div className="premium-input-wrap" style={{ marginTop: '0.85rem' }}>
            <label>Optional: Original PowerPoint Download URL</label>
            <input 
              type="url"
              placeholder="https://... (optional link to raw .pptx file)"
              value={slideDeckUrl}
              onChange={e => setSlideDeckUrl(e.target.value)}
              disabled={isPending}
              style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px', width: '100%' }}
            />
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
              Optional reference link for staff who want to download the original slide file.
            </p>
          </div>
        </div>
      )}

      {errorMsg && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '1rem' }}>{errorMsg}</p>}

      <button 
        type="submit" 
        className="premium-btn-primary" 
        style={{ width: '100%', justifyContent: 'center', marginTop: '1.25rem' }}
        disabled={isPending || !title || (mode === 'LINK' ? !slideDeckUrl : parsedSectionCount <= 0)}
      >
        {isPending ? 'Saving Lesson…' : mode === 'LINK' ? 'Add PowerPoint Presentation' : 'Publish Scrollytelling Deck ✨'}
      </button>
    </form>
  )
}
