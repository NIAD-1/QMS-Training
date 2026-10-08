'use client'

import { useState, useTransition, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createModuleAction, updateModuleAction, deleteModuleAction } from '@/modules/admin/actions'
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
  isLiveCourse?: boolean
  liveSessionsCount?: number
}

export function CurriculumSidebarClient({
  courseId,
  modules = [],
  canEdit = true,
  isLiveCourse = false,
  liveSessionsCount = 0,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const safeModules = useMemo(() => (Array.isArray(modules) ? modules : []), [modules])

  // Track expanded state for each module (all expanded by default)
  const [expandedModuleIds, setExpandedModuleIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    safeModules.forEach((m) => {
      if (m?.id) initial[m.id] = true
    })
    return initial
  })

  // Module rename state
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null)
  const [editingModuleTitle, setEditingModuleTitle] = useState('')

  // New module state
  const [newModuleTitle, setNewModuleTitle] = useState('')
  const [isAddingModule, setIsAddingModule] = useState(false)
  const [moduleError, setModuleError] = useState<string | null>(null)

  const toggleModule = (id: string) => {
    setExpandedModuleIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const expandAll = () => {
    const next: Record<string, boolean> = {}
    safeModules.forEach((m) => {
      if (m?.id) next[m.id] = true
    })
    setExpandedModuleIds(next)
  }

  const collapseAll = () => {
    const next: Record<string, boolean> = {}
    safeModules.forEach((m) => {
      if (m?.id) next[m.id] = false
    })
    setExpandedModuleIds(next)
  }

  const allExpanded = safeModules.length > 0 && safeModules.every((m) => m?.id && expandedModuleIds[m.id])

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newModuleTitle.trim()) return

    setIsAddingModule(true)
    setModuleError(null)

    try {
      const formData = new FormData()
      formData.append('title', newModuleTitle.trim())
      formData.append('sortOrder', safeModules.length.toString())

      await createModuleAction(courseId, formData)
      setNewModuleTitle('')
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setModuleError(err?.message || 'Failed to create module.')
    } finally {
      setIsAddingModule(false)
    }
  }

  const handleSaveModuleTitle = async (moduleId: string) => {
    if (!editingModuleTitle.trim()) {
      setEditingModuleId(null)
      return
    }

    startTransition(async () => {
      try {
        const formData = new FormData()
        formData.append('title', editingModuleTitle.trim())
        await updateModuleAction(courseId, moduleId, formData)
        setEditingModuleId(null)
        router.refresh()
      } catch (err: any) {
        alert(err?.message || 'Failed to update module title.')
      }
    })
  }

  const handleDeleteModule = async (moduleId: string, moduleTitle: string, lessonCount: number) => {
    const promptMsg =
      lessonCount > 0
        ? `Are you sure you want to delete "${moduleTitle}" and all ${lessonCount} lesson(s) inside it?`
        : `Delete empty module "${moduleTitle}"?`

    if (!window.confirm(promptMsg)) return

    startTransition(async () => {
      try {
        await deleteModuleAction(courseId, moduleId)
        router.refresh()
      } catch (err: any) {
        alert(err?.message || 'Failed to delete module.')
      }
    })
  }

  const handleQuickAddContent = (moduleId: string) => {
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

  const totalLessons = useMemo(() => {
    return safeModules.reduce((acc, m) => acc + (Array.isArray(m?.lessons) ? m.lessons.length : 0), 0)
  }, [safeModules])

  if (isLiveCourse) {
    return (
      <aside className="premium-sidebar-outline" style={{ width: '380px', minWidth: '360px', flexShrink: 0 }}>
        {/* Sidebar Header for Live Training */}
        <div className="sidebar-outline-header" style={{ padding: '1.25rem 1.25rem 1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }} />
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Live Training Pipeline</h3>
          </div>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
            4-Stage Synchronous Architecture
          </p>
        </div>

        <div
          className="sidebar-outline-scroll"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          {/* Card 1: Stage 1 Pre-Test */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('stage-1-pretest-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            style={{
              textAlign: 'left',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f5132', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Stage 1
              </span>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', backgroundColor: '#ecfdf5', color: '#065f46' }}>
                5-Min Timed
              </span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
              Baseline Pre-Test
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
              Diagnostic evaluation before room entry
            </div>
          </button>

          {/* Card 2: Stage 2 Live Classroom */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('stage-2-live-classes-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            style={{
              textAlign: 'left',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f5132', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Stage 2
              </span>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', backgroundColor: '#ecfdf5', color: '#065f46' }}>
                {liveSessionsCount > 0 ? `${liveSessionsCount} Active` : 'Schedule'}
              </span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
              Virtual Classroom
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
              WebRTC / Teams / Stream meeting room
            </div>
          </button>

          {/* Card 3: Stage 3 Post-Test */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('stage-3-posttest-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            style={{
              textAlign: 'left',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f5132', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Stage 3
              </span>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', backgroundColor: '#ecfdf5', color: '#065f46' }}>
                5-Min Timed
              </span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
              Final Post-Test
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
              Mastery evaluation auto-submits at 00:00
            </div>
          </button>

          {/* Card 4: Stage 4 Attendance & Audience */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('stage-4-attendance-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            style={{
              textAlign: 'left',
              padding: '0.85rem 1rem',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f5132', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Stage 4
              </span>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', backgroundColor: '#e0e7ff', color: '#3730a3' }}>
                PIN &amp; Roster
              </span>
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
              Attendance &amp; Certification
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
              PIN broadcast, attendance log, ISO certificate
            </div>
          </button>

          {/* Card 5: Settings */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('course-settings-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            style={{
              textAlign: 'left',
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              cursor: 'pointer',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>
              Course Metadata &amp; Policies
            </div>
          </button>

          {/* Optional: Supplementary Reading */}
          {safeModules.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('supplementary-handouts-section')
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
              style={{
                textAlign: 'left',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>
                Supplementary Handouts ({safeModules.length} Modules)
              </div>
            </button>
          )}
        </div>
      </aside>
    )
  }

  return (
    <aside className="premium-sidebar-outline" style={{ width: '380px', minWidth: '360px', flexShrink: 0 }}>
      {/* Sidebar Header */}
      <div className="sidebar-outline-header" style={{ padding: '1.25rem 1.25rem 1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Curriculum</h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              {safeModules.length} Modules • {totalLessons} Lessons
            </p>
          </div>
          {safeModules.length > 0 && (
            <button
              type="button"
              onClick={allExpanded ? collapseAll : expandAll}
              style={{
                background: 'none',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                padding: '0.25rem 0.5rem',
                fontSize: '0.72rem',
                fontWeight: 600,
                color: '#64748b',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              title={allExpanded ? 'Collapse all modules' : 'Expand all modules'}
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          )}
        </div>
        <div style={{ marginTop: '0.6rem' }}>
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('live-classes-section')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: isLiveCourse ? '#064e3b' : '#ecfdf5',
              color: isLiveCourse ? '#ffffff' : '#065f46',
              border: isLiveCourse ? '1px solid #059669' : '1px solid #a7f3d0',
              padding: '0.55rem 0.85rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: isLiveCourse ? '0 2px 8px rgba(6, 78, 59, 0.2)' : 'none',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              Live Training Session
            </span>
            <span style={{
              fontSize: '0.72rem',
              padding: '1px 6px',
              borderRadius: '4px',
              backgroundColor: isLiveCourse ? '#10b981' : '#d1fae5',
              color: isLiveCourse ? '#022c22' : '#065f46',
              fontWeight: 800,
            }}>
              {liveSessionsCount > 0 ? `${liveSessionsCount} Active` : 'Schedule'}
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable Module List */}
      <div
        className="sidebar-outline-scroll"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        {safeModules.map((mod, modIdx) => {
          const isExpanded = !!expandedModuleIds[mod.id]
          const isEditing = editingModuleId === mod.id
          const modLessons = Array.isArray(mod?.lessons) ? mod.lessons : []
          const modLessonsCount = modLessons.length

          return (
            <div
              key={mod.id}
              className="outline-module-card"
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                background: '#ffffff',
                boxShadow: '0 2px 5px rgba(0,0,0,0.02)',
                overflow: 'hidden',
                transition: 'border-color 0.2s',
              }}
            >
              {/* Module Header / Accordion Bar */}
              <div
                style={{
                  padding: '0.75rem 0.85rem',
                  background: isExpanded ? '#f8fafc' : '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  cursor: isEditing ? 'default' : 'pointer',
                  borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none',
                  userSelect: 'none',
                }}
                onClick={() => !isEditing && toggleModule(mod.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 0 }}>
                  <span style={{ color: '#94a3b8', display: 'flex', alignItems: 'center' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="9" cy="12" r="1"></circle>
                      <circle cx="9" cy="5" r="1"></circle>
                      <circle cx="9" cy="19" r="1"></circle>
                      <circle cx="15" cy="12" r="1"></circle>
                      <circle cx="15" cy="5" r="1"></circle>
                      <circle cx="15" cy="19" r="1"></circle>
                    </svg>
                  </span>

                  {isEditing ? (
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flex: 1 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        value={editingModuleTitle}
                        onChange={(e) => setEditingModuleTitle(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveModuleTitle(mod.id)
                          if (e.key === 'Escape') setEditingModuleId(null)
                        }}
                        style={{
                          flex: 1,
                          padding: '0.2rem 0.4rem',
                          borderRadius: '4px',
                          border: '1px solid #0d83c2',
                          fontSize: '0.85rem',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveModuleTitle(mod.id)}
                        disabled={isPending}
                        style={{
                          background: '#0d83c2',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '0.25rem 0.5rem',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingModuleId(null)}
                        style={{
                          background: 'white',
                          border: '1px solid #cbd5e1',
                          borderRadius: '4px',
                          padding: '0.25rem 0.5rem',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        Close
                      </button>
                    </div>
                  ) : (
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          color: '#1e293b',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={mod.title}
                      >
                        Module {modIdx + 1}: {mod.title}
                      </div>
                    </div>
                  )}
                </div>

                {!isEditing && (
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.45rem',
                        borderRadius: '10px',
                        background: modLessonsCount > 0 ? '#e0f2fe' : '#f1f5f9',
                        color: modLessonsCount > 0 ? '#0369a1' : '#64748b',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {modLessonsCount} {modLessonsCount === 1 ? 'lesson' : 'lessons'}
                    </span>

                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingModuleId(mod.id)
                            setEditingModuleTitle(mod.title)
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          title="Rename module"
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#3b82f6')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                          </svg>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteModule(mod.id, mod.title, modLessonsCount)}
                          disabled={isPending}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          title="Delete module"
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                        </button>
                      </>
                    )}

                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        color: '#64748b',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s',
                        marginLeft: '0.2rem',
                      }}
                      onClick={() => toggleModule(mod.id)}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </span>
                  </div>
                )}
              </div>

              {/* Module Content / Lessons List */}
              {isExpanded && (
                <div style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {modLessonsCount === 0 ? (
                    <div
                      style={{
                        padding: '1rem 0.75rem',
                        textAlign: 'center',
                        color: '#94a3b8',
                        fontSize: '0.8rem',
                        fontStyle: 'italic',
                        background: '#f8fafc',
                        borderRadius: '6px',
                        border: '1px dashed #e2e8f0',
                      }}
                    >
                      No lessons in this module yet
                    </div>
                  ) : (
                    modLessons.map((lesson) => (
                      <LessonItemEditor
                        key={lesson.id}
                        courseId={courseId}
                        moduleId={mod.id}
                        lesson={lesson}
                      />
                    ))
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleQuickAddContent(mod.id)}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        marginTop: '0.35rem',
                        border: '1px dashed #059669',
                        borderRadius: '6px',
                        background: '#f0fdf4',
                        color: '#059669',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#dcfce7'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#f0fdf4'
                      }}
                    >
                      <span style={{ fontSize: '1rem', lineHeight: 1 }}>+</span> Add Content to Module {modIdx + 1}
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {/* Add New Module Form */}
        {canEdit && (
          <form
            onSubmit={handleAddModule}
            style={{
              marginTop: '0.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              background: '#f8fafc',
              padding: '1rem',
              borderRadius: '10px',
              border: '1px dashed #cbd5e1',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>Add New Module</div>
            <input
              value={newModuleTitle}
              onChange={(e) => {
                setNewModuleTitle(e.target.value)
                setModuleError(null)
              }}
              placeholder="e.g. Module 6: SOP on Audit Protocols"
              disabled={isAddingModule}
              required
              style={{
                padding: '0.55rem 0.75rem',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.85rem',
                outline: 'none',
              }}
            />
            {moduleError && <div style={{ fontSize: '0.75rem', color: '#ef4444' }}>{moduleError}</div>}
            <button
              type="submit"
              disabled={isAddingModule || !newModuleTitle.trim()}
              style={{
                padding: '0.55rem',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155',
                borderRadius: '6px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: isAddingModule ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (!isAddingModule) e.currentTarget.style.background = '#f1f5f9'
              }}
              onMouseLeave={(e) => {
                if (!isAddingModule) e.currentTarget.style.background = '#ffffff'
              }}
            >
              {isAddingModule ? 'Adding Module...' : '+ Add Module'}
            </button>
          </form>
        )}
      </div>
    </aside>
  )
}
