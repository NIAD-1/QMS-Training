'use client'

import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import type { StaffComplianceRecord } from '@/modules/reporting/repository'
import { formatDirectorateName, getDirectorateKey } from '@/lib/constants/directorates'

interface Props {
  staffRecords: StaffComplianceRecord[]
}

type Status = StaffComplianceRecord['status']

const STATUS_SEGMENTS: { status: Status; label: string; color: string }[] = [
  { status: 'COMPLETED', label: 'Completed', color: '#16835d' },
  { status: 'IN_PROGRESS', label: 'In progress', color: '#d49a22' },
  { status: 'ASSIGNED', label: 'Not started', color: '#94a3b8' },
  { status: 'OVERDUE', label: 'Overdue', color: '#c2413b' },
  { status: 'EXPIRED', label: 'Expired', color: '#6b6da8' },
]

export function CompliancePerformanceView({ staffRecords }: Props) {
  const [selectedDirectorate, setSelectedDirectorate] = useState('ALL')
  const [selectedCourse, setSelectedCourse] = useState('ALL')

  const directorates = useMemo(() => Array.from(new Set(staffRecords.map((record) => getDirectorateKey(record.department))))
    .sort((a, b) => formatDirectorateName(a).localeCompare(formatDirectorateName(b))), [staffRecords])

  const courses = useMemo(() => {
    const unique = new Map<string, { id: string; label: string }>()
    staffRecords.forEach((record) => unique.set(record.courseId, { id: record.courseId, label: `${record.courseCode} — ${record.courseTitle}` }))
    return Array.from(unique.values()).sort((a, b) => a.label.localeCompare(b.label))
  }, [staffRecords])

  const filteredRecords = useMemo(() => staffRecords.filter((record) =>
    (selectedDirectorate === 'ALL' || getDirectorateKey(record.department) === selectedDirectorate)
    && (selectedCourse === 'ALL' || record.courseId === selectedCourse)
  ), [staffRecords, selectedDirectorate, selectedCourse])

  const departmentRows = useMemo(() => {
    const groups = new Map<string, {
      staff: Set<string>
      assigned: number
      completed: number
      inProgress: number
      outstanding: number
      scoreTotal: number
      scoredRecords: number
    }>()

    filteredRecords.forEach((record) => {
      const key = getDirectorateKey(record.department)
      const group = groups.get(key) || {
        staff: new Set<string>(), assigned: 0, completed: 0, inProgress: 0, outstanding: 0, scoreTotal: 0, scoredRecords: 0,
      }
      group.staff.add(record.userId)
      group.assigned += 1
      if (record.status === 'COMPLETED') group.completed += 1
      if (record.status === 'IN_PROGRESS') group.inProgress += 1
      if (record.status === 'ASSIGNED' || record.status === 'OVERDUE' || record.status === 'EXPIRED') group.outstanding += 1
      if (record.postTestScore !== null) {
        group.scoreTotal += record.postTestScore
        group.scoredRecords += 1
      }
      groups.set(key, group)
    })

    return Array.from(groups, ([department, data]) => ({
      department,
      staff: data.staff.size,
      assigned: data.assigned,
      completed: data.completed,
      inProgress: data.inProgress,
      outstanding: data.outstanding,
      completion: data.assigned ? Math.round((data.completed / data.assigned) * 100) : 0,
      averageFinalScore: data.scoredRecords ? Math.round(data.scoreTotal / data.scoredRecords) : null,
    })).sort((a, b) => b.assigned - a.assigned || formatDirectorateName(a.department).localeCompare(formatDirectorateName(b.department)))
  }, [filteredRecords])

  const statusCounts = useMemo(() => STATUS_SEGMENTS.map((segment) => ({
    ...segment,
    count: filteredRecords.filter((record) => record.status === segment.status).length,
  })), [filteredRecords])

  const statusTotal = filteredRecords.length
  let currentAngle = 0
  const gradientStops = statusCounts.filter((segment) => segment.count > 0).map((segment) => {
    const start = currentAngle
    currentAngle += (segment.count / Math.max(statusTotal, 1)) * 360
    return `${segment.color} ${start}deg ${currentAngle}deg`
  })
  const chartBackground = statusTotal ? `conic-gradient(${gradientStops.join(', ')})` : '#e8eeeb'
  const completed = statusCounts.find((segment) => segment.status === 'COMPLETED')?.count || 0
  const completionRate = statusTotal ? Math.round((completed / statusTotal) * 100) : 0

  function resetFilters() {
    setSelectedDirectorate('ALL')
    setSelectedCourse('ALL')
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <section className="feature-panel" aria-label="Report filters" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'end', flexWrap: 'wrap', gap: '0.85rem' }}>
          <label style={{ display: 'grid', gap: '0.35rem', flex: '1 1 250px', color: '#475569', fontSize: '0.82rem', fontWeight: 600 }}>
            Directorate or office
            <select value={selectedDirectorate} onChange={(event) => setSelectedDirectorate(event.target.value)} style={filterStyle}>
              <option value="ALL">All directorates and offices</option>
              {directorates.map((department) => <option key={department} value={department}>{formatDirectorateName(department)}</option>)}
            </select>
          </label>
          <label style={{ display: 'grid', gap: '0.35rem', flex: '1 1 300px', color: '#475569', fontSize: '0.82rem', fontWeight: 600 }}>
            Course
            <select value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)} style={filterStyle}>
              <option value="ALL">All courses</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
            </select>
          </label>
          <button type="button" onClick={resetFilters} style={{ ...filterStyle, flex: '0 0 auto', cursor: 'pointer', color: '#0f6c4e', fontWeight: 700 }}>Clear filters</button>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))', gap: '1.25rem', alignItems: 'start' }}>
        <section className="feature-panel" aria-labelledby="status-chart-title" style={{ padding: '1.25rem' }}>
          <p className="panel-label">Current selection</p>
          <h3 id="status-chart-title" style={{ margin: '0 0 1rem', color: '#15251d' }}>Training status</h3>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: '1.5rem' }}>
            <div role="img" aria-label={`${statusTotal} course records; ${completionRate}% completed`} style={{ width: '174px', height: '174px', flex: '0 0 174px', borderRadius: '50%', background: chartBackground, display: 'grid', placeItems: 'center' }}>
              <div style={{ width: '108px', height: '108px', borderRadius: '50%', background: '#fff', display: 'grid', placeContent: 'center', textAlign: 'center' }}>
                <strong style={{ fontSize: '1.55rem', color: '#15251d', lineHeight: 1.1 }}>{completionRate}%</strong>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>completed</span>
              </div>
            </div>
            <ul style={{ display: 'grid', gap: '0.6rem', margin: 0, padding: 0, listStyle: 'none', minWidth: '150px' }}>
              {statusCounts.map((segment) => (
                <li key={segment.status} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', color: '#475569', fontSize: '0.82rem' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span aria-hidden="true" style={{ width: '9px', height: '9px', borderRadius: '50%', background: segment.color }} />
                    {segment.label}
                  </span>
                  <strong style={{ color: '#15251d' }}>{segment.count}</strong>
                </li>
              ))}
            </ul>
          </div>
          <p style={{ margin: '1rem 0 0', color: '#64748b', fontSize: '0.78rem', textAlign: 'center' }}>{statusTotal} course assignment{statusTotal === 1 ? '' : 's'} in this view</p>
        </section>

        <section className="feature-panel" aria-labelledby="directorate-table-title" style={{ minWidth: 0 }}>
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0' }}>
            <p className="panel-label">Completion and assessment results</p>
            <h3 id="directorate-table-title" style={{ margin: 0, color: '#15251d' }}>By directorate</h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem', minWidth: '680px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.035em' }}>
                  <th style={cellHeaderStyle}>Directorate</th>
                  <th style={cellHeaderStyle}>Staff</th>
                  <th style={cellHeaderStyle}>Assigned</th>
                  <th style={cellHeaderStyle}>Completed</th>
                  <th style={cellHeaderStyle}>In progress</th>
                  <th style={cellHeaderStyle}>Outstanding</th>
                  <th style={cellHeaderStyle}>Completion</th>
                  <th style={cellHeaderStyle}>Avg. final score</th>
                </tr>
              </thead>
              <tbody>
                {departmentRows.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No training records match these filters.</td></tr>
                ) : departmentRows.map((row) => (
                  <tr key={row.department} style={{ borderBottom: '1px solid #edf1ef' }}>
                    <td style={{ ...cellStyle, fontWeight: 600, color: '#24372d' }}>{formatDirectorateName(row.department)}</td>
                    <td style={cellStyle}>{row.staff}</td>
                    <td style={cellStyle}>{row.assigned}</td>
                    <td style={cellStyle}>{row.completed}</td>
                    <td style={cellStyle}>{row.inProgress}</td>
                    <td style={cellStyle}>{row.outstanding}</td>
                    <td style={{ ...cellStyle, fontWeight: 700 }}>{row.completion}%</td>
                    <td style={cellStyle}>{row.averageFinalScore === null ? '—' : `${row.averageFinalScore}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

const filterStyle: CSSProperties = {
  width: '100%',
  minHeight: '42px',
  padding: '0.55rem 0.75rem',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  background: '#fff',
  color: '#24372d',
  fontSize: '0.88rem',
}

const cellHeaderStyle: CSSProperties = {
  padding: '0.8rem 0.75rem',
  whiteSpace: 'nowrap',
}

const cellStyle: CSSProperties = {
  padding: '0.85rem 0.75rem',
  color: '#475569',
  whiteSpace: 'nowrap',
}
