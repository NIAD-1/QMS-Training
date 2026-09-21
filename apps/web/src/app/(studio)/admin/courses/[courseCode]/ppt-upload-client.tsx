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

const AI_CONVERSION_PROMPT = `Please convert the following PowerPoint slides or training presentation into an interactive scrollytelling web deck for the NAFDAC QMS Academy portal.

Return ONLY a valid JSON array matching this exact schema:
[
  {
    "order": 0,
    "title": "Clear Slide Title",
    "badge": "CATEGORY OR PROTOCOL (e.g. REGULATORY TIMELINE, GOVERNANCE, AUDIT PROTOCOL)",
    "body": "<ul><li>Key point 1 with <strong>bold emphasis</strong></li><li>Key point 2</li></ul>",
    "takeaway": "One-sentence executive compliance takeaway that officers must remember.",
    "bgColor": "#ffffff",
    "animation": "fade-up"
  }
]

Requirements:
1. Break down every slide into an interactive section card.
2. Format body text with clean HTML tags (<ul>, <li>, <p>, <strong>).
3. Provide an authoritative compliance "badge" and concise "takeaway" for each slide.
4. Output valid, raw JSON only without markdown code fences or conversational text.

Here is my presentation content:
`

function parseHtmlOutlineIntoSections(htmlOrText: string) {
  const sections: any[] = []
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = htmlOrText

  const slideElements = tempDiv.querySelectorAll('section, .slide, .section, article')
  if (slideElements.length > 0) {
    slideElements.forEach((el, idx) => {
      const heading = el.querySelector('h1, h2, h3, h4, header')?.textContent?.trim() || `Section ${idx + 1}`
      const clone = el.cloneNode(true) as HTMLElement
      clone.querySelector('h1, h2, h3, h4, header')?.remove()
      const bodyHtml = clone.innerHTML.trim() || '<p>Review the presentation section details.</p>'
      const strongText = clone.querySelector('strong, b')?.textContent?.trim()
      
      sections.push({
        order: idx,
        title: heading,
        badge: 'QMS PROTOCOL',
        body: bodyHtml,
        takeaway: strongText ? `Key Requirement: ${strongText}` : 'Adhere strictly to standard operating quality procedures.',
        bgColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
        animation: 'fade-up'
      })
    })
  } else {
    const headings = tempDiv.querySelectorAll('h1, h2, h3')
    if (headings.length > 0) {
      headings.forEach((h, idx) => {
        const title = h.textContent?.trim() || `Section ${idx + 1}`
        let bodyHtml = ''
        let sibling = h.nextElementSibling
        while (sibling && !['H1', 'H2', 'H3'].includes(sibling.tagName)) {
          bodyHtml += sibling.outerHTML
          sibling = sibling.nextElementSibling
        }
        sections.push({
          order: idx,
          title,
          badge: 'QMS INSTRUCTION',
          body: bodyHtml || '<p>Review module presentation content.</p>',
          takeaway: 'Comply strictly with institutional regulatory guidelines.',
          bgColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
          animation: 'fade-up'
        })
      })
    } else {
      sections.push({
        order: 0,
        title: 'Training Module Presentation',
        badge: 'QMS OVERVIEW',
        body: htmlOrText.startsWith('<') ? htmlOrText : `<p>${htmlOrText}</p>`,
        takeaway: 'Adhere to all regulatory standards detailed in this presentation.',
        bgColor: '#ffffff',
        animation: 'fade-up'
      })
    }
  }

  return sections
}

export function PPTUploadClient({ courseId, moduleId, modules }: Props) {
  const [selectedModuleId, setSelectedModuleId] = useState(moduleId)
  const [mode, setMode] = useState<'LINK' | 'SCROLLY' | 'HTML'>('LINK')
  const [title, setTitle] = useState('')
  const [slideDeckUrl, setSlideDeckUrl] = useState('')
  const [scrollyJson, setScrollyJson] = useState('')
  const [htmlCode, setHtmlCode] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)

  const parsedSectionCount = (() => {
    if (!scrollyJson.trim()) return 0
    try {
      const parsed = JSON.parse(scrollyJson)
      return Array.isArray(parsed) ? parsed.length : 0
    } catch {
      return -1 // Invalid JSON
    }
  })()

  const detectedEmbedType = (() => {
    if (!slideDeckUrl.trim()) return null
    const lower = slideDeckUrl.toLowerCase()
    if (lower.includes('<iframe')) return 'HTML <iframe> Embed Code'
    if (lower.includes('sharepoint.com') || lower.includes('onedrive')) return 'Microsoft SharePoint / OneDrive'
    if (lower.includes('docs.google.com/presentation')) return 'Google Slides'
    if (lower.includes('canva.com')) return 'Canva Presentation'
    if (lower.includes('gamma.app')) return 'Gamma App Presentation'
    if (lower.includes('sway.office.com') || lower.includes('sway.cloud.microsoft')) return 'Microsoft Sway'
    if (lower.endsWith('.pdf')) return 'PDF Slide Document'
    if (lower.startsWith('http://') || lower.startsWith('https://')) return 'Web Presentation Link'
    return 'Custom Embed Code'
  })()

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(AI_CONVERSION_PROMPT)
    setCopySuccess(true)
    setTimeout(() => setCopySuccess(false), 3000)
  }

  const handleLoadSample = () => {
    if (!title) setTitle('SOP Regulations: Stakeholders Engagement Presentation')
    setScrollyJson(JSON.stringify(SAMPLE_SOP_SECTIONS, null, 2))
    setErrorMsg(null)
  }

  const handleConvertHtmlToSections = () => {
    if (!scrollyJson.trim()) {
      setErrorMsg('Please paste your HTML or presentation text into the box first.')
      return
    }
    try {
      const converted = parseHtmlOutlineIntoSections(scrollyJson.trim())
      setScrollyJson(JSON.stringify(converted, null, 2))
      setErrorMsg(null)
    } catch (e: any) {
      setErrorMsg('Could not parse HTML: ' + e?.message)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMsg('Please enter a lesson title.')
      return
    }

    let finalSlideUrl = slideDeckUrl.trim()
    if (finalSlideUrl.includes('<iframe')) {
      const srcMatch = finalSlideUrl.match(/src=["']([^"']+)["']/i)
      if (srcMatch && srcMatch[1]) {
        finalSlideUrl = srcMatch[1]
      }
    }

    if (mode === 'LINK' && !finalSlideUrl) {
      setErrorMsg('Please enter a valid presentation URL or paste an <iframe> embed code.')
      return
    }

    if (mode === 'SCROLLY') {
      if (parsedSectionCount <= 0) {
        setErrorMsg('Please enter valid JSON sections (or click "Auto-Convert HTML" or "Load SOP Sample Template").')
        return
      }
    }

    if (mode === 'HTML') {
      if (!htmlCode.trim()) {
        setErrorMsg('Please enter the interactive HTML/web code for your presentation.')
        return
      }
    }

    setIsPending(true)
    setErrorMsg(null)

    try {
      const formData = new FormData()
      formData.append('moduleId', selectedModuleId)
      formData.append('title', title.trim())
      formData.append('lessonType', 'SLIDE_DECK')

      if (mode === 'LINK') {
        formData.append('slideDeckUrl', finalSlideUrl)
      } else if (mode === 'SCROLLY') {
        formData.append('contentBody', scrollyJson.trim())
        if (finalSlideUrl) {
          formData.append('slideDeckUrl', finalSlideUrl)
        }
      } else if (mode === 'HTML') {
        formData.append('contentBody', htmlCode.trim())
        if (finalSlideUrl) {
          formData.append('slideDeckUrl', finalSlideUrl)
        }
      }

      if (audioUrl.trim()) {
        formData.append('resourceUrl', audioUrl.trim())
      }

      await createLessonAction(courseId, selectedModuleId, formData)

      setTitle('')
      setSlideDeckUrl('')
      setScrollyJson('')
      setHtmlCode('')
      setAudioUrl('')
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
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', backgroundColor: '#f1f5f9', padding: '0.3rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => { setMode('LINK'); setErrorMsg(null) }}
          style={{
            padding: '0.5rem',
            borderRadius: '6px',
            border: 'none',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'LINK' ? '#ffffff' : 'transparent',
            color: mode === 'LINK' ? '#0f172a' : '#64748b',
            boxShadow: mode === 'LINK' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
          }}
        >
          🌐 Embed Code / URL
        </button>
        <button
          type="button"
          onClick={() => { setMode('SCROLLY'); setErrorMsg(null) }}
          style={{
            padding: '0.5rem',
            borderRadius: '6px',
            border: 'none',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'SCROLLY' ? '#0f5132' : 'transparent',
            color: mode === 'SCROLLY' ? '#ffffff' : '#64748b',
            boxShadow: mode === 'SCROLLY' ? '0 1px 3px rgba(15,81,50,0.2)' : 'none',
          }}
        >
          ✨ Interactive Web Deck (AI)
        </button>
        <button
          type="button"
          onClick={() => { setMode('HTML'); setErrorMsg(null) }}
          style={{
            padding: '0.5rem',
            borderRadius: '6px',
            border: 'none',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: mode === 'HTML' ? '#0284c7' : 'transparent',
            color: mode === 'HTML' ? '#ffffff' : '#64748b',
            boxShadow: mode === 'HTML' ? '0 1px 3px rgba(2,132,199,0.2)' : 'none',
          }}
        >
          💻 Web Code / HTML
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

      {mode === 'LINK' && (
        <div className="premium-input-wrap" style={{ marginTop: '1rem' }}>
          <label>Presentation Embed Code or Online URL *</label>
          <input 
            type="text"
            required
            placeholder='Paste https://... link OR complete <iframe src="..."> embed code'
            value={slideDeckUrl}
            onChange={e => setSlideDeckUrl(e.target.value)}
            disabled={isPending}
            style={{ padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '8px', width: '100%', fontSize: '0.88rem' }}
          />
          {detectedEmbedType && (
            <div style={{ marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#059669', fontSize: '0.78rem', fontWeight: 600 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Recognized format: {detectedEmbedType}</span>
            </div>
          )}
          <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem', lineHeight: 1.4 }}>
            Supports <strong>SharePoint</strong>, <strong>OneDrive</strong>, <strong>Google Slides</strong>, <strong>Canva</strong>, <strong>Gamma</strong>, <strong>Microsoft Sway</strong>, or raw <code>&lt;iframe&gt;</code> embed codes.
          </p>
        </div>
      )}

      {mode === 'SCROLLY' && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
              Interactive Web Sections (JSON or HTML) *
            </label>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopyPrompt}
                style={{
                  background: copySuccess ? '#dcfce7' : '#f0fdf4',
                  border: '1px solid #86efac',
                  color: '#166534',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  borderRadius: '6px',
                  padding: '0.25rem 0.6rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                title="Copy ready prompt to paste into ChatGPT or Claude with your PowerPoint"
              >
                {copySuccess ? '✓ Copied AI Prompt!' : '📋 Copy AI Prompt'}
              </button>

              <button
                type="button"
                onClick={handleConvertHtmlToSections}
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1d4ed8',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  borderRadius: '6px',
                  padding: '0.25rem 0.6rem',
                  cursor: 'pointer',
                }}
                title="Auto-convert pasted HTML outline into interactive sections"
              >
                🪄 Auto-Convert HTML
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  color: '#475569',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  padding: '0.25rem 0.6rem',
                  cursor: 'pointer',
                }}
              >
                Sample Template
              </button>
            </div>
          </div>

          <textarea
            required
            rows={8}
            placeholder={`Paste JSON sections from ChatGPT/Claude, e.g.:\n[\n  {\n    "order": 0,\n    "title": "1. Scope & Regulations",\n    "badge": "TIMELINE",\n    "body": "<ul><li>Held after 45-day comment period</li></ul>",\n    "takeaway": "45-day window is mandatory."\n  }\n]\n\nTip: You can also paste HTML with <h2> and <p> and click "🪄 Auto-Convert HTML"!`}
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
              {parsedSectionCount > 0 ? `✓ ${parsedSectionCount} interactive slide sections ready` : parsedSectionCount === -1 ? '✗ Invalid JSON syntax (use "Auto-Convert HTML" if you pasted HTML)' : 'Paste JSON array or HTML code'}
            </span>
          </div>

          <div className="premium-input-wrap" style={{ marginTop: '0.85rem' }}>
            <label>Optional: Reference Slide File / Download URL</label>
            <input 
              type="text"
              placeholder="https://... (optional link to raw .pptx or SharePoint file)"
              value={slideDeckUrl}
              onChange={e => setSlideDeckUrl(e.target.value)}
              disabled={isPending}
              style={{ padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px', width: '100%' }}
            />
          </div>
        </div>
      )}

      {mode === 'HTML' && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
              Interactive Web Page Code (HTML / CSS / Embed) *
            </label>
          </div>

          <textarea
            required
            rows={9}
            placeholder={`Paste your custom interactive web presentation code or widget here, e.g.:\n<div class="qms-deck">\n  <h2>Title</h2>\n  <p>Presentation text and content...</p>\n</div>`}
            value={htmlCode}
            onChange={e => setHtmlCode(e.target.value)}
            disabled={isPending}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              lineHeight: 1.4,
              backgroundColor: '#f8fafc',
              color: '#0f172a',
            }}
          />

          <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem' }}>
            Renders directly as an interactive web module inside the course player, followed by the assessment checkpoint.
          </p>
        </div>
      )}

      {/* Audio Narration / Background Music Field */}
      <div className="premium-input-wrap" style={{ marginTop: '1.25rem', padding: '1rem', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>🎙️ Optional Audio Narration / Background Music URL</span>
          <span style={{ fontSize: '0.7rem', color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>Audio Guide</span>
        </label>
        <input 
          type="text"
          placeholder="https://... (.mp3, .m4a, or audio stream URL)"
          value={audioUrl}
          onChange={e => setAudioUrl(e.target.value)}
          disabled={isPending}
          style={{ padding: '0.55rem 0.75rem', border: '1px solid #cbd5e1', borderRadius: '8px', width: '100%', fontSize: '0.85rem', background: '#ffffff' }}
        />
        <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem', margin: 0, lineHeight: 1.4 }}>
          Attach a voiceover walkthrough or ambient background audio. An interactive floating audio player with play/pause, loop, and mute controls will automatically accompany the presentation.
        </p>
      </div>

      {errorMsg && <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '1rem' }}>{errorMsg}</p>}

      <button 
        type="submit" 
        className="premium-btn-primary" 
        style={{ width: '100%', justifyContent: 'center', marginTop: '1.25rem' }}
        disabled={isPending || !title || (mode === 'LINK' ? !slideDeckUrl : mode === 'SCROLLY' ? parsedSectionCount <= 0 : !htmlCode.trim())}
      >
        {isPending ? 'Saving Lesson…' : mode === 'LINK' ? 'Add Presentation Embed 🌐' : mode === 'SCROLLY' ? 'Publish Interactive Web Deck ✨' : 'Publish Web Presentation 💻'}
      </button>
    </form>
  )
}
