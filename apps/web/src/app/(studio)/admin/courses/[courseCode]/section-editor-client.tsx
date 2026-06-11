'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateLessonAction } from '@/modules/admin/actions'

type AnimationType = 'fade-up' | 'fade-in' | 'slide-left' | 'slide-right' | 'scale-up' | 'zoom'

type ContentSection = {
  order: number
  title: string
  body: string
  bgColor: string
  layout: 'default' | 'centered' | 'title-only'
  animation: AnimationType
}

type Props = {
  courseId: string
  moduleId: string
  lessonId: string
  lessonTitle: string
  sections: ContentSection[]
}

export function SectionEditorClient({ courseId, moduleId, lessonId, lessonTitle, sections: initialSections }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [sections, setSections] = useState<ContentSection[]>(initialSections)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)

  const updateSection = (idx: number, updates: Partial<ContentSection>) => {
    setSections(prev => prev.map((s, i) => i === idx ? { ...s, ...updates } : s))
  }

  const deleteSection = (idx: number) => {
    if (!window.confirm(`Delete section "${sections[idx].title}"?`)) return
    setSections(prev => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i })))
  }

  const moveSection = (idx: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? idx - 1 : idx + 1
    if (newIdx < 0 || newIdx >= sections.length) return
    const newSections = [...sections]
    const temp = newSections[idx]
    newSections[idx] = newSections[newIdx]
    newSections[newIdx] = temp
    setSections(newSections.map((s, i) => ({ ...s, order: i })))
  }

  const addSection = () => {
    setSections(prev => [...prev, {
      order: prev.length,
      title: 'New Section',
      body: '<p>Add your content here.</p>',
      bgColor: '#ffffff',
      layout: 'default',
      animation: 'fade-up' as AnimationType,
    }])
    setEditingIdx(sections.length)
  }

  const handleSave = () => {
    startTransition(async () => {
      try {
        const formData = new FormData()
        formData.append('title', lessonTitle)
        formData.append('contentBody', JSON.stringify(sections))
        await updateLessonAction(courseId, moduleId, lessonId, formData)
        setEditingIdx(null)
        router.refresh()
      } catch (err) {
        alert('Failed to save sections.')
        console.error(err)
      }
    })
  }

  return (
    <div style={{ marginTop: '1rem' }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: '1rem'
      }}>
        <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0, fontWeight: 600 }}>
          {sections.length} sections
        </p>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={addSection}
            style={{
              padding: '0.35rem 0.75rem', borderRadius: '6px',
              border: '1px solid #cbd5e1', background: '#fff',
              color: '#334155', fontSize: '0.8rem', fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            + Add Section
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            style={{
              padding: '0.35rem 0.75rem', borderRadius: '6px',
              border: 'none', background: '#0d83c2',
              color: '#fff', fontSize: '0.8rem', fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {isPending ? 'Saving...' : 'Save All Sections'}
          </button>
        </div>
      </div>

      <div style={{
        maxHeight: '400px', overflowY: 'auto',
        border: '1px solid #e2e8f0', borderRadius: '8px',
        background: '#f8fafc'
      }}>
        {sections.map((section, i) => (
          <div key={i} style={{
            padding: '0.75rem 1rem',
            borderBottom: i < sections.length - 1 ? '1px solid #e2e8f0' : 'none',
          }}>
            {editingIdx === i ? (
              /* ── Editing Mode ─────────── */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <input
                  value={section.title}
                  onChange={e => updateSection(i, { title: e.target.value })}
                  style={{
                    padding: '0.4rem 0.6rem', borderRadius: '6px',
                    border: '1px solid #cbd5e1', fontSize: '0.85rem',
                    fontWeight: 600
                  }}
                  placeholder="Section title"
                />
                <textarea
                  value={section.body}
                  onChange={e => updateSection(i, { body: e.target.value })}
                  rows={4}
                  style={{
                    padding: '0.4rem 0.6rem', borderRadius: '6px',
                    border: '1px solid #cbd5e1', fontSize: '0.8rem',
                    fontFamily: 'monospace', resize: 'vertical'
                  }}
                  placeholder="HTML content"
                />
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <select
                    value={section.layout}
                    onChange={e => updateSection(i, { layout: e.target.value as ContentSection['layout'] })}
                    style={{
                      padding: '0.35rem 0.5rem', borderRadius: '6px',
                      border: '1px solid #cbd5e1', fontSize: '0.8rem'
                    }}
                  >
                    <option value="default">Default</option>
                    <option value="centered">Centered</option>
                    <option value="title-only">Title Only</option>
                  </select>
                  <select
                    value={section.animation || 'fade-up'}
                    onChange={e => updateSection(i, { animation: e.target.value as AnimationType })}
                    style={{
                      padding: '0.35rem 0.5rem', borderRadius: '6px',
                      border: '1px solid #cbd5e1', fontSize: '0.8rem'
                    }}
                  >
                    <option value="fade-up">⬆ Fade Up</option>
                    <option value="fade-in">◉ Fade In</option>
                    <option value="slide-left">⬅ Slide Left</option>
                    <option value="slide-right">➡ Slide Right</option>
                    <option value="scale-up">⬛ Scale Up</option>
                    <option value="zoom">🔍 Zoom</option>
                  </select>
                  <input
                    type="color"
                    value={section.bgColor}
                    onChange={e => updateSection(i, { bgColor: e.target.value })}
                    style={{ width: '32px', height: '32px', border: 'none', cursor: 'pointer' }}
                    title="Background color"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingIdx(null)}
                    style={{
                      marginLeft: 'auto', padding: '0.3rem 0.6rem',
                      borderRadius: '6px', border: '1px solid #cbd5e1',
                      background: '#fff', color: '#475569',
                      fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer'
                    }}
                  >Done</button>
                </div>
              </div>
            ) : (
              /* ── Display Mode ─────────── */
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{
                  fontSize: '0.7rem', fontWeight: 700, color: '#0d83c2',
                  background: 'rgba(13,131,194,0.08)', padding: '0.15rem 0.4rem',
                  borderRadius: '8px', minWidth: '24px', textAlign: 'center'
                }}>{i + 1}</span>
                <div style={{
                  width: '14px', height: '14px', borderRadius: '3px',
                  background: section.bgColor, border: '1px solid #cbd5e1', flexShrink: 0
                }} />
                <span style={{ fontSize: '0.85rem', color: '#334155', fontWeight: 500, flex: 1 }}>
                  {section.title}
                </span>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button type="button" onClick={() => moveSection(i, 'up')} disabled={i === 0}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '2px', fontSize: '0.8rem' }}
                    title="Move up">↑</button>
                  <button type="button" onClick={() => moveSection(i, 'down')} disabled={i === sections.length - 1}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '2px', fontSize: '0.8rem' }}
                    title="Move down">↓</button>
                  <button type="button" onClick={() => setEditingIdx(i)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6', padding: '2px' }}
                    title="Edit section">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                  </button>
                  <button type="button" onClick={() => deleteSection(i)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '2px' }}
                    title="Delete section">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
