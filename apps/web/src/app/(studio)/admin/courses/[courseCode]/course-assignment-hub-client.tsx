'use client'

import { useState, useTransition, useMemo } from 'react'
import { intelligentAssignCourseAction } from '@/modules/admin/actions'

type StaffMember = {
  id: string
  name: string
  email: string
  department?: string | null
  role?: string
}

type Props = {
  courseId: string
  courseCode: string
  courseTitle: string
  allStaff: StaffMember[]
  defaultDeadlineDays: number | null
  isMandatoryInitial: boolean
  canEdit: boolean
}

const DEPARTMENTS = [
  'ALL',
  'Pharmacovigilance',
  'Quality Assurance',
  'Laboratory Services',
  'Registration & Regulatory Affairs',
  'Food Safety',
  'ICT',
  'Internal Audit',
  'Administration & Human Resources',
  'Legal Services',
]

export function CourseAssignmentHubClient({
  courseId,
  courseCode,
  courseTitle,
  allStaff,
  defaultDeadlineDays,
  isMandatoryInitial,
  canEdit,
}: Props) {
  const [mode, setMode] = useState<'INDIVIDUAL' | 'GROUP' | 'EMAILS'>('INDIVIDUAL')
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([])
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([])
  const [manualEmails, setManualEmails] = useState('')
  const [dueInDays, setDueInDays] = useState<number>(defaultDeadlineDays ?? 30)
  const [isMandatory, setIsMandatory] = useState<boolean>(isMandatoryInitial)

  const [staffSearchQuery, setStaffSearchQuery] = useState('')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Filtered staff list for individual selection
  const filteredStaff = useMemo(() => {
    const q = staffSearchQuery.trim().toLowerCase()
    return allStaff.filter((staff) => {
      const matchSearch =
        !q ||
        staff.name.toLowerCase().includes(q) ||
        staff.email.toLowerCase().includes(q) ||
        (staff.department && staff.department.toLowerCase().includes(q))

      const matchDept =
        deptFilter === 'ALL' ||
        (staff.department && staff.department.toLowerCase() === deptFilter.toLowerCase())

      return matchSearch && matchDept
    })
  }, [allStaff, staffSearchQuery, deptFilter])

  // Count officers in selected departments
  const groupAudienceCount = useMemo(() => {
    if (selectedDepartments.includes('ALL')) {
      return allStaff.length
    }
    const deptsLower = selectedDepartments.map((d) => d.toLowerCase())
    return allStaff.filter((s) => s.department && deptsLower.includes(s.department.toLowerCase())).length
  }, [allStaff, selectedDepartments])

  // Auto-calculated due date
  const calculatedDueDate = useMemo(() => {
    if (!dueInDays || dueInDays <= 0) return null
    const d = new Date()
    d.setDate(d.getDate() + Number(dueInDays))
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  }, [dueInDays])

  function handleToggleStaff(id: string) {
    setSelectedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  function handleSelectAllFiltered() {
    const filteredIds = filteredStaff.map((s) => s.id)
    setSelectedStaffIds((prev) => Array.from(new Set([...prev, ...filteredIds])))
  }

  function handleClearStaffSelection() {
    setSelectedStaffIds([])
  }

  function handleToggleDepartment(dept: string) {
    if (dept === 'ALL') {
      setSelectedDepartments((prev) => (prev.includes('ALL') ? [] : ['ALL']))
      return
    }
    setSelectedDepartments((prev) => {
      const withoutAll = prev.filter((d) => d !== 'ALL')
      if (withoutAll.includes(dept)) {
        return withoutAll.filter((d) => d !== dept)
      }
      return [...withoutAll, dept]
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)

    if (mode === 'INDIVIDUAL' && selectedStaffIds.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one officer from the dropdown.' })
      return
    }
    if (mode === 'GROUP' && selectedDepartments.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one department or directorate.' })
      return
    }
    if (mode === 'EMAILS' && !manualEmails.trim()) {
      setFeedback({ type: 'error', text: 'Please enter at least one valid officer email address.' })
      return
    }

    startTransition(async () => {
      const fd = new FormData()
      fd.append('courseId', courseId)
      fd.append('mode', mode)
      fd.append('mandatory', isMandatory ? 'true' : 'false')
      fd.append('dueInDays', dueInDays.toString())

      if (mode === 'INDIVIDUAL') {
        fd.append('userIds', selectedStaffIds.join(','))
      } else if (mode === 'GROUP') {
        fd.append('departments', selectedDepartments.join(','))
      } else if (mode === 'EMAILS') {
        fd.append('emails', manualEmails)
      }

      const res = await intelligentAssignCourseAction(fd)
      if (res.success) {
        setFeedback({
          type: 'success',
          text: res.message || `Successfully assigned ${res.count ?? ''} officer(s).`,
        })
        if (mode === 'INDIVIDUAL') setSelectedStaffIds([])
        if (mode === 'GROUP') setSelectedDepartments([])
        if (mode === 'EMAILS') setManualEmails('')
      } else {
        setFeedback({
          type: 'error',
          text: res.error || 'Failed to complete assignment.',
        })
      }
    })
  }

  return (
    <div className="premium-editor-section" id="course-assignment-hub" style={{ borderLeft: '4px solid #0284c7' }}>
      <div className="section-header-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <span style={{ fontSize: '1.4rem' }}>🎯</span>
            <h2 style={{ margin: 0 }}>Intelligent Course Assignment Command</h2>
          </div>
          <p style={{ margin: '0.35rem 0 0', color: '#64748b', fontSize: '0.88rem' }}>
            Assign <strong>{courseCode}</strong> ({courseTitle}) to individual staff officers, directorate groups, or external colleagues with customizable deadlines and automated email alerts.
          </p>
        </div>

        <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '0.25rem', borderRadius: '10px', gap: '0.25rem' }}>
          <button
            type="button"
            onClick={() => setMode('INDIVIDUAL')}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '7px',
              border: 'none',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              backgroundColor: mode === 'INDIVIDUAL' ? '#ffffff' : 'transparent',
              color: mode === 'INDIVIDUAL' ? '#0369a1' : '#64748b',
              boxShadow: mode === 'INDIVIDUAL' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span>👤</span> Individual Officers
            {selectedStaffIds.length > 0 && (
              <span style={{ backgroundColor: '#0284c7', color: '#fff', fontSize: '0.72rem', padding: '1px 6px', borderRadius: '999px' }}>
                {selectedStaffIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMode('GROUP')}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '7px',
              border: 'none',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              backgroundColor: mode === 'GROUP' ? '#ffffff' : 'transparent',
              color: mode === 'GROUP' ? '#059669' : '#64748b',
              boxShadow: mode === 'GROUP' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span>🏢</span> Directorate / Groups
            {selectedDepartments.length > 0 && (
              <span style={{ backgroundColor: '#059669', color: '#fff', fontSize: '0.72rem', padding: '1px 6px', borderRadius: '999px' }}>
                {selectedDepartments.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMode('EMAILS')}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '7px',
              border: 'none',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              backgroundColor: mode === 'EMAILS' ? '#ffffff' : 'transparent',
              color: mode === 'EMAILS' ? '#7c3aed' : '#64748b',
              boxShadow: mode === 'EMAILS' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span>✉️</span> Direct Emails
          </button>
        </div>
      </div>

      {feedback && (
        <div
          style={{
            margin: '1.25rem 0',
            padding: '0.85rem 1.15rem',
            borderRadius: '10px',
            fontSize: '0.9rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            border: `1.5px solid ${feedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          <span>{feedback.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ marginTop: '1.25rem' }}>
        {/* ── MODE 1: INDIVIDUAL SEARCHABLE COMBOBOX ── */}
        {mode === 'INDIVIDUAL' && (
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #cbd5e1', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', display: 'block' }}>
                  Select Target Officers ({selectedStaffIds.length} Selected)
                </label>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Search and multi-select officers from the NAFDAC directory.
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  style={{
                    background: '#f0fdf4',
                    color: '#166534',
                    border: '1px solid #bbf7d0',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✓ Select All ({filteredStaff.length})
                </button>
                {selectedStaffIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearStaffSelection}
                    style={{
                      background: '#fef2f2',
                      color: '#991b1b',
                      border: '1px solid #fecaca',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ✕ Clear Selection
                  </button>
                )}
              </div>
            </div>

            {/* Selected Chips Bar */}
            {selectedStaffIds.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem', maxHeight: '110px', overflowY: 'auto', padding: '0.5rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                {selectedStaffIds.map((id) => {
                  const staff = allStaff.find((s) => s.id === id)
                  if (!staff) return null
                  return (
                    <span
                      key={id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        background: '#e0f2fe',
                        color: '#0369a1',
                        border: '1px solid #bae6fd',
                        borderRadius: '999px',
                        padding: '0.2rem 0.65rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                      }}
                    >
                      <span>{staff.name}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleStaff(id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#0284c7',
                          cursor: 'pointer',
                          fontWeight: 800,
                          fontSize: '0.82rem',
                          padding: '0 2px',
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  )
                })}
              </div>
            )}

            {/* Search Input & Department Filter */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '0.95rem' }}>
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="Filter officers by name or email..."
                  value={staffSearchQuery}
                  onChange={(e) => setStaffSearchQuery(e.target.value)}
                  onFocus={() => setIsDropdownOpen(true)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem 0.65rem 2.4rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.88rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.88rem',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <option value="ALL">Filter Department: All Directorates ({allStaff.length})</option>
                  {DEPARTMENTS.filter((d) => d !== 'ALL').map((dept) => {
                    const count = allStaff.filter((s) => s.department?.toLowerCase() === dept.toLowerCase()).length
                    return (
                      <option key={dept} value={dept}>
                        {dept} ({count})
                      </option>
                    )
                  })}
                </select>
              </div>
            </div>

            {/* Scrollable Staff Selector List */}
            <div
              style={{
                maxHeight: '260px',
                overflowY: 'auto',
                border: '1.5px solid #e2e8f0',
                borderRadius: '8px',
                background: '#ffffff',
              }}
            >
              {filteredStaff.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
                  No officers matched &quot;{staffSearchQuery}&quot; in {deptFilter} directorate.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1px', background: '#e2e8f0' }}>
                  {filteredStaff.map((staff) => {
                    const isSelected = selectedStaffIds.includes(staff.id)
                    const initials = staff.name
                      ? staff.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()
                      : 'NF'

                    return (
                      <div
                        key={staff.id}
                        onClick={() => handleToggleStaff(staff.id)}
                        style={{
                          backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                          padding: '0.65rem 0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.65rem',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                          borderLeft: isSelected ? '3px solid #0284c7' : '3px solid transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} // handled by parent onClick
                          style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#0284c7' }}
                        />
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: isSelected ? '#0284c7' : '#e2e8f0',
                            color: isSelected ? '#ffffff' : '#475569',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.75rem',
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {staff.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {staff.department || 'General'} • {staff.email}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── MODE 2: GROUP & DEPARTMENT SELECTION ── */}
        {mode === 'GROUP' && (
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #cbd5e1', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', display: 'block' }}>
                Select Directorates &amp; Departments
              </label>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                All active officers within the selected directorates will automatically be enrolled.
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.65rem' }}>
              {DEPARTMENTS.map((dept) => {
                const isSelected = selectedDepartments.includes(dept)
                const count =
                  dept === 'ALL'
                    ? allStaff.length
                    : allStaff.filter((s) => s.department?.toLowerCase() === dept.toLowerCase()).length

                return (
                  <label
                    key={dept}
                    onClick={(e) => {
                      e.preventDefault()
                      handleToggleDepartment(dept)
                    }}
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '8px',
                      border: `1.5px solid ${isSelected ? '#059669' : '#e2e8f0'}`,
                      backgroundColor: isSelected ? '#ecfdf5' : '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? '0 2px 6px rgba(5,150,105,0.1)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        style={{ cursor: 'pointer', accentColor: '#059669' }}
                      />
                      <span style={{ fontWeight: isSelected ? 800 : 600, fontSize: '0.85rem', color: '#0f172a' }}>
                        {dept === 'ALL' ? '🌐 All NAFDAC Personnel' : dept}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: isSelected ? '#065f46' : '#64748b', background: isSelected ? '#d1fae5' : '#f1f5f9', padding: '2px 8px', borderRadius: '999px' }}>
                      {count} staff
                    </span>
                  </label>
                )
              })}
            </div>

            {selectedDepartments.length > 0 && (
              <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', fontSize: '0.85rem', color: '#065f46', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>👥</span>
                <span>
                  Estimated Audience: <strong>{groupAudienceCount} active officers</strong> across {selectedDepartments.length} selected group(s).
                </span>
              </div>
            )}
          </div>
        )}

        {/* ── MODE 3: DIRECT EMAIL DISPATCH ── */}
        {mode === 'EMAILS' && (
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #cbd5e1', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', display: 'block' }}>
                Paste Colleague Email Addresses
              </label>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                Enter officer email addresses separated by commas or newlines. Officers who have not logged in yet will be provisioned an activation invite pass.
              </span>
            </div>

            <textarea
              rows={4}
              value={manualEmails}
              onChange={(e) => setManualEmails(e.target.value)}
              placeholder="e.g. officer.bello@nafdac.gov.ng, consultant.ada@nafdac.gov.ng&#10;inspector.john@nafdac.gov.ng"
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                fontSize: '0.9rem',
                fontFamily: 'monospace',
                lineHeight: 1.5,
              }}
            />
          </div>
        )}

        {/* ── UNIFIED SETTINGS CONTROLS (DUE DATE & MANDATORY STATUS) ── */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
              Completion Deadline (Days)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input
                type="number"
                min="1"
                max="365"
                value={dueInDays}
                onChange={(e) => setDueInDays(Number(e.target.value))}
                style={{
                  width: '110px',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  backgroundColor: '#ffffff',
                }}
              />
              {calculatedDueDate && (
                <span style={{ fontSize: '0.82rem', color: '#0369a1', fontWeight: 700, background: '#e0f2fe', padding: '0.35rem 0.65rem', borderRadius: '6px' }}>
                  📅 Due by {calculatedDueDate}
                </span>
              )}
            </div>
          </div>

          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <input
                type="checkbox"
                checked={isMandatory}
                onChange={(e) => setIsMandatory(e.target.checked)}
                style={{ width: '20px', height: '20px', accentColor: '#0f5132', cursor: 'pointer' }}
              />
              <div>
                <strong style={{ fontSize: '0.9rem', color: '#0f172a', display: 'block' }}>
                  Enforce as Mandatory Training
                </strong>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Officers must complete this course before compliance audit deadlines.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* ── DISPATCH BUTTON & ACTION BAR ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
            {mode === 'INDIVIDUAL' && (
              <span>Target: <strong>{selectedStaffIds.length}</strong> selected officer(s)</span>
            )}
            {mode === 'GROUP' && (
              <span>Target: <strong>{groupAudienceCount}</strong> officer(s) in {selectedDepartments.length} directorate(s)</span>
            )}
            {mode === 'EMAILS' && (
              <span>Target: Direct email invitations</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending || !canEdit}
            style={{
              backgroundColor: isPending ? '#94a3b8' : '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.75rem 1.75rem',
              fontWeight: 800,
              fontSize: '0.95rem',
              cursor: isPending || !canEdit ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 12px rgba(2,132,199,0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            {isPending ? (
              <>⏳ Dispatching Assignments &amp; Emails...</>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13"></path><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                Confirm &amp; Dispatch Assignment
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
