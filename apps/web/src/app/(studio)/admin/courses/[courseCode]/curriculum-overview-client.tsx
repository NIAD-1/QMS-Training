'use client'

import { useState, useMemo } from 'react'
import { LessonItemEditor } from './lesson-item-editor'

type Lesson = {
  id: string
  title: string
  lessonType: string
  contentBody?: string | null
  slideDeckUrl?: string | null
  resourceUrl?: string | null
  streamEmbedUrl?: string | null
  streamVideoUrl?: string | null
  durationMinutes?: number | null
  isRequired?: boolean
}

type Module = {
  id: string
  title: string
  description?: string | null
  sortOrder: number
  lessons: Lesson[]
}

type Props = {
  courseId: string
  modules?: Module[]
  canEdit?: boolean
}

export function CurriculumOverviewClient({ courseId, modules = [], canEdit = true }: Props) {
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>('ALL')

  const safeModules: Module[] = useMemo(() => (Array.isArray(modules) ? modules : []), [modules])
  const filteredModules: Module[] = useMemo(() => {
    return selectedModuleFilter === 'ALL'
      ? safeModules
      : safeModules.filter((m: Module) => m?.id === selectedModuleFilter)
  }, [selectedModuleFilter, safeModules])

  const totalLessons = useMemo(() => {
    return safeModules.reduce((acc: number, m: Module) => acc + (Array.isArray(m?.lessons) ? m.lessons.length : 0), 0)
  }, [safeModules])

  const handleQuickAdd = (moduleId: string) => {
    window.dispatchEvent(
      new CustomEvent('select-target-module', {
        detail: { moduleId, tile: 'VIDEO' },
      })
    )
    const el = document.getElementById('add-content-section')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="premium-editor-section" id="curriculum-overview-section">
      <div className="section-header-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>Course Curriculum & Content Structure</h2>
          <p>Inspect and manage all modules and lessons created for this course.</p>
        </div>
        
        {safeModules.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>Filter Module:</span>
            <select
              value={selectedModuleFilter}
              onChange={(e) => setSelectedModuleFilter(e.target.value)}
              style={{
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#1e293b',
                background: '#ffffff',
              }}
            >
              <option value="ALL">All Modules ({safeModules.length})</option>
              {safeModules.map((m, idx) => {
                const count = Array.isArray(m?.lessons) ? m.lessons.length : 0
                return (
                  <option key={m.id} value={m.id}>
                    Module {idx + 1}: {m.title} ({count} {count === 1 ? 'lesson' : 'lessons'})
                  </option>
                )
              })}
            </select>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {filteredModules.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
            <p style={{ color: '#64748b', margin: 0 }}>No modules found. Add a module in the sidebar to get started.</p>
          </div>
        ) : (
          filteredModules.map((mod, modIdx) => {
            const actualIdx = safeModules.findIndex((m) => m?.id === mod?.id)
            const modLessons = Array.isArray(mod?.lessons) ? mod.lessons : []
            const modLessonsCount = modLessons.length
            return (
              <div
                key={mod.id}
                style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  overflow: 'hidden',
                }}
              >
                {/* Module Header Bar */}
                <div
                  style={{
                    padding: '1rem 1.25rem',
                    background: '#f8fafc',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span
                      style={{
                        background: '#0d83c2',
                        color: 'white',
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '6px',
                        letterSpacing: '0.02em',
                      }}
                    >
                      MOD {actualIdx >= 0 ? actualIdx + 1 : modIdx + 1}
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                      {mod.title}
                    </h3>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '12px',
                        background: modLessonsCount > 0 ? '#ecfdf5' : '#f1f5f9',
                        color: modLessonsCount > 0 ? '#059669' : '#64748b',
                        border: `1px solid ${modLessonsCount > 0 ? '#a7f3d0' : '#e2e8f0'}`,
                      }}
                    >
                      {modLessonsCount} {modLessonsCount === 1 ? 'Lesson' : 'Lessons'}
                    </span>

                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(mod.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          background: '#ffffff',
                          border: '1px solid #059669',
                          color: '#059669',
                          padding: '0.3rem 0.75rem',
                          borderRadius: '6px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f0fdf4'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#ffffff'
                        }}
                      >
                        <span>+</span> Add Content
                      </button>
                    )}
                  </div>
                </div>

                {/* Lessons in this Module */}
                <div style={{ padding: '1rem 1.25rem' }}>
                  {modLessonsCount === 0 ? (
                    <div
                      style={{
                        padding: '1.5rem',
                        textAlign: 'center',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px dashed #cbd5e1',
                        color: '#64748b',
                        fontSize: '0.9rem',
                      }}
                    >
                      No lessons have been added to this module yet.{' '}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(mod.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#059669',
                            fontWeight: 700,
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            marginLeft: '0.25rem',
                          }}
                        >
                          Add content now →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {modLessons.map((lesson: Lesson) => (
                        <div
                          key={lesson.id}
                          style={{
                            background: '#f8fafc',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            padding: '0.5rem',
                          }}
                        >
                          <LessonItemEditor
                            courseId={courseId}
                            moduleId={mod.id}
                            lesson={lesson}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
