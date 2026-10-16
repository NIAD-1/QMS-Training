'use client'

import { useState, useMemo } from 'react'
import type { StaffComplianceRecord } from '@/modules/reporting/repository'
import { formatDirectorateName, NAFDAC_DIRECTORATES } from '@/lib/constants/directorates'
import {
  syncAndEmailAllCertificatesAction,
  resendCertificateEmailAction,
  auditAndNotifyIncompleteCertificatesAction,
  restoreAndReconcileCompletedCertificatesAction,
} from '@/modules/admin/actions'

interface Props {
  staffRecords: StaffComplianceRecord[]
}

export function StaffComplianceTable({ staffRecords }: Props) {
  const [search, setSearch] = useState('')
  const [selectedDept, setSelectedDept] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isAuditing, setIsAuditing] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [resendingKey, setResendingKey] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function handleRestoreCompletedOfficers() {
    if (!confirm('This will scan all officers who passed the Post-Test or finished their training, auto-reconcile all lessons to 100% completed, restore any certificates that were mistakenly placed on hold, and dispatch their verified certificate emails. Proceed?')) {
      return
    }
    setIsRestoring(true)
    setToastMessage(null)
    try {
      const res = await restoreAndReconcileCompletedCertificatesAction()
      if (res.success) {
        setToastMessage({
          type: 'success',
          text: res.message,
        })
      } else {
        setToastMessage({ type: 'error', text: 'Failed to restore completed officers.' })
      }
    } catch (e) {
      setToastMessage({ type: 'error', text: e instanceof Error ? e.message : 'Error restoring completed officers.' })
    } finally {
      setIsRestoring(false)
    }
  }

  async function handleAuditIncompleteCertificates() {
    if (!confirm('This audit scans ONLY for officers who have NOT passed the final Post-Test. Any officer who passed the final Post-Test or whose course is marked completed is fully protected and will NOT be affected. Proceed?')) {
      return
    }
    setIsAuditing(true)
    setToastMessage(null)
    try {
      const res = await auditAndNotifyIncompleteCertificatesAction(false)
      if (res.success) {
        setToastMessage({
          type: 'success',
          text: res.message,
        })
      } else {
        setToastMessage({ type: 'error', text: 'Failed to audit certificates.' })
      }
    } catch (e) {
      setToastMessage({ type: 'error', text: e instanceof Error ? e.message : 'Error auditing certificates.' })
    } finally {
      setIsAuditing(false)
    }
  }

  async function handleSyncCertificates() {
    setIsSyncing(true)
    setToastMessage(null)
    try {
      const res = await syncAndEmailAllCertificatesAction()
      if (res.success) {
        setToastMessage({
          type: 'success',
          text: res.message,
        })
      } else {
        setToastMessage({ type: 'error', text: 'Failed to sync certificates.' })
      }
    } catch (e) {
      setToastMessage({ type: 'error', text: e instanceof Error ? e.message : 'Error syncing certificates.' })
    } finally {
      setIsSyncing(false)
    }
  }

  async function handleResendEmail(userId: string, courseId: string, officerName: string, officerEmail: string) {
    const key = `${userId}_${courseId}`
    setResendingKey(key)
    setToastMessage(null)
    try {
      const res = await resendCertificateEmailAction(userId, courseId)
      if (res.success) {
        setToastMessage({
          type: 'success',
          text: `Official certificate email successfully dispatched to ${officerName} (${officerEmail}).`,
        })
      } else {
        setToastMessage({ type: 'error', text: res.error || 'Failed to dispatch email.' })
      }
    } catch (e) {
      setToastMessage({ type: 'error', text: e instanceof Error ? e.message : 'Error sending email.' })
    } finally {
      setResendingKey(null)
    }
  }

  // Extract unique directorates present in records plus official ones
  const directorates = useMemo(() => {
    const set = new Set<string>()
    staffRecords.forEach((r) => {
      if (r.department) set.add(r.department)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [staffRecords])

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase()
    return staffRecords.filter((rec) => {
      // Search text
      if (q) {
        const matchesName = rec.name.toLowerCase().includes(q)
        const matchesEmail = rec.email.toLowerCase().includes(q)
        const matchesDept = rec.department.toLowerCase().includes(q)
        const matchesCourse = rec.courseCode.toLowerCase().includes(q) || rec.courseTitle.toLowerCase().includes(q)
        const matchesCert = rec.certificateNumber ? rec.certificateNumber.toLowerCase().includes(q) : false
        if (!matchesName && !matchesEmail && !matchesDept && !matchesCourse && !matchesCert) {
          return false
        }
      }

      // Directorate filter
      if (selectedDept !== 'ALL') {
        if (rec.department.toLowerCase() !== selectedDept.toLowerCase()) {
          return false
        }
      }

      // Status filter
      if (selectedStatus !== 'ALL') {
        if (selectedStatus === 'COMPLETED' && rec.status !== 'COMPLETED') return false
        if (selectedStatus === 'IN_PROGRESS' && rec.status !== 'IN_PROGRESS') return false
        if (selectedStatus === 'ASSIGNED' && (rec.status === 'COMPLETED' || rec.status === 'IN_PROGRESS')) return false
      }

      return true
    })
  }, [staffRecords, search, selectedDept, selectedStatus])

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredRecords.slice(start, start + pageSize)
  }, [filteredRecords, currentPage, pageSize])

  // Summary counts
  const totalCount = staffRecords.length
  const completedCount = staffRecords.filter((r) => r.status === 'COMPLETED').length
  const inProgressCount = staffRecords.filter((r) => r.status === 'IN_PROGRESS').length
  const assignedCount = staffRecords.filter((r) => r.status !== 'COMPLETED' && r.status !== 'IN_PROGRESS').length

  // CSV Export handler
  function handleExportCSV() {
    const headers = [
      'Officer Name',
      'Email Address',
      'Directorate',
      'Course Code',
      'Course Title',
      'Training Status',
      'Pre-Test Score (%)',
      'Post-Test Score (%)',
      'Passed Mastery Test',
      'Certificate Number',
      'Completion Date',
      'Assigned Date',
    ]

    const rows = filteredRecords.map((r) => [
      `"${r.name.replace(/"/g, '""')}"`,
      `"${r.email.replace(/"/g, '""')}"`,
      `"${formatDirectorateName(r.department).replace(/"/g, '""')}"`,
      `"${r.courseCode.replace(/"/g, '""')}"`,
      `"${r.courseTitle.replace(/"/g, '""')}"`,
      `"${r.status}"`,
      r.preTestScore !== null ? `${r.preTestScore}%` : 'N/A',
      r.postTestScore !== null ? `${r.postTestScore}%` : 'N/A',
      r.passed ? 'YES' : 'NO',
      r.certificateNumber ? `"${r.certificateNumber}"` : 'None',
      r.completedAt ? new Date(r.completedAt).toLocaleDateString('en-GB') : 'Pending',
      r.assignedAt ? new Date(r.assignedAt).toLocaleDateString('en-GB') : '',
    ])

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `nafdac_qms_staff_training_report_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <section className="feature-panel" style={{ marginTop: '2.5rem' }}>
      {/* Header with Title and Actions */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <p className="panel-label">Individual Staff Audit & Records</p>
          <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.25rem', color: '#0f172a' }}>
            Staff Training Compliance Directory
          </h3>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
            Inspect all enrolled officers, audit pre-test/post-test scores, tracking status, and certificates.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <a
            href="/api/admin/reports/annexure-09-docx"
            download
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.25rem',
              background: '#1d4ed8',
              color: '#ffffff',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            }}
            title="Download official NAFDAC SOP Ref. No.: NAFDAC-QMS-017-04 Annexure 09 Training Register formatted for Microsoft Word"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            Annexure 09 Register (Word / .docx)
          </a>
          <a
            href="/api/admin/reports/annexure-09-csv"
            download
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.25rem',
              background: '#047857',
              color: '#ffffff',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            }}
            title="Download official NAFDAC SOP Ref. No.: NAFDAC-QMS-017-04 Annexure 09 Training Register for Excel"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Annexure 09 Register (CSV / Excel)
          </a>
          <a
            href="/api/admin/reports/training-records-csv"
            download
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.25rem',
              background: '#0f6c4e',
              color: '#ffffff',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
          >
            Download Full Audit Records (CSV)
          </a>
          <button
            type="button"
            onClick={handleExportCSV}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.1rem',
              background: '#ffffff',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
          >
            Export Current Filter (CSV)
          </button>
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncCertificates}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.1rem',
              background: isSyncing ? '#f1f5f9' : '#ecfdf5',
              color: isSyncing ? '#94a3b8' : '#065f46',
              border: '1px solid #a7f3d0',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: isSyncing ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
            title="Scan all completed officers and post-test passers to ensure their official certificate email is dispatched"
          >
            {isSyncing ? 'Syncing Certificates...' : 'Email All Passed Certificates'}
          </button>
          <button
            type="button"
            disabled={isRestoring}
            onClick={handleRestoreCompletedOfficers}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.15rem',
              background: isRestoring ? '#f1f5f9' : '#059669',
              color: isRestoring ? '#94a3b8' : '#ffffff',
              border: '1px solid #047857',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: isRestoring ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
            }}
            title="Restore and confirm all officers who passed the post-test or completed training, backfill 100% lessons, and dispatch verified certificate emails"
          >
            {isRestoring ? 'Restoring Completed Officers...' : 'Restore & Confirm Completed Officers'}
          </button>
          <button
            type="button"
            disabled={isAuditing}
            onClick={handleAuditIncompleteCertificates}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.1rem',
              background: isAuditing ? '#f1f5f9' : '#fffbeb',
              color: isAuditing ? '#94a3b8' : '#b45309',
              border: '1px solid #fde68a',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: isAuditing ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
            title="Scan for premature certificates (officers who have not finished all modules or post-test), place them on hold, and notify learners to complete the course"
          >
            {isAuditing ? 'Auditing Certificates...' : 'Audit & Reconcile Premature Certificates'}
          </button>
        </div>
      </div>

      {toastMessage && (
        <div
          style={{
            padding: '0.85rem 1.5rem',
            background: toastMessage.type === 'success' ? '#f0fdf4' : '#fef2f2',
            borderBottom: `1px solid ${toastMessage.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
            color: toastMessage.type === 'success' ? '#166534' : '#991b1b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <span>{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: toastMessage.type === 'success' ? '#166534' : '#991b1b',
              fontWeight: 700,
              fontSize: '1rem',
              marginLeft: '1rem',
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Quick Summary Pill Bar */}
      <div style={{ padding: '0.85rem 1.5rem', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.85rem' }}>
        <span style={{ color: '#334155' }}>
          Total Officers: <strong style={{ color: '#0f172a' }}>{totalCount}</strong>
        </span>
        <span style={{ color: '#059669' }}>
          Completed: <strong>{completedCount}</strong>
        </span>
        <span style={{ color: '#d97706' }}>
          In Progress: <strong>{inProgressCount}</strong>
        </span>
        <span style={{ color: '#64748b' }}>
          Assigned / Pending: <strong>{assignedCount}</strong>
        </span>
      </div>

      {/* Filter and Search Controls */}
      <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', background: '#ffffff' }}>
        {/* Search Input */}
        <div style={{ flex: '1 1 240px', position: 'relative' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search staff by name, email, or course..."
            style={{
              width: '100%',
              padding: '0.55rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              color: '#0f172a',
              outline: 'none',
            }}
          />
        </div>

        {/* Directorate Dropdown */}
        <div style={{ flex: '0 1 200px' }}>
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value)
              setPage(1)
            }}
            style={{
              width: '100%',
              padding: '0.55rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              color: '#0f172a',
              background: '#ffffff',
            }}
          >
            <option value="ALL">All Directorates</option>
            {directorates.map((dept) => (
              <option key={dept} value={dept}>
                {formatDirectorateName(dept)}
              </option>
            ))}
          </select>
        </div>

        {/* Status Dropdown */}
        <div style={{ flex: '0 1 180px' }}>
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value)
              setPage(1)
            }}
            style={{
              width: '100%',
              padding: '0.55rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              color: '#0f172a',
              background: '#ffffff',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ASSIGNED">Assigned / Not Started</option>
          </select>
        </div>

        {/* Page Size */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: '#64748b' }}>
          <span>Show:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value))
              setPage(1)
            }}
            style={{
              padding: '0.4rem 0.5rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '0.8rem',
              background: '#ffffff',
            }}
          >
            <option value={15}>15</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Staff Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <th style={{ padding: '0.85rem 1.25rem' }}>Staff Officer</th>
              <th style={{ padding: '0.85rem 1rem' }}>Directorate</th>
              <th style={{ padding: '0.85rem 1rem' }}>Assigned Course</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Status</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Pre-Test</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Post-Test</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Certificate</th>
              <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Completed Date</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#94a3b8' }}>
                  No staff records found matching your filters.
                </td>
              </tr>
            ) : (
              paginatedRecords.map((rec) => {
                const isCompleted = rec.status === 'COMPLETED'
                const isInProgress = rec.status === 'IN_PROGRESS'

                return (
                  <tr
                    key={rec.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {/* Staff Officer */}
                    <td style={{ padding: '0.85rem 1.25rem' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{rec.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{rec.email}</div>
                    </td>

                    {/* Directorate */}
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '6px',
                          background: '#f1f5f9',
                          color: '#334155',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                        }}
                      >
                        {formatDirectorateName(rec.department)}
                      </span>
                    </td>

                    {/* Course */}
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: '#0f6c4e',
                          background: '#ecfdf5',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '4px',
                          marginBottom: '0.15rem',
                        }}
                      >
                        {rec.courseCode}
                      </span>
                      <div style={{ fontSize: '0.8rem', color: '#334155', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={rec.courseTitle}>
                        {rec.courseTitle}
                      </div>
                    </td>

                    {/* Status */}
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      {isCompleted ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.6rem', borderRadius: '999px', background: '#ecfdf5', color: '#059669', fontSize: '0.75rem', fontWeight: 600 }}>
                          Completed
                        </span>
                      ) : isInProgress ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.6rem', borderRadius: '999px', background: '#fffbeb', color: '#d97706', fontSize: '0.75rem', fontWeight: 600 }}>
                          In Progress
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.25rem 0.6rem', borderRadius: '999px', background: '#f1f5f9', color: '#64748b', fontSize: '0.75rem', fontWeight: 600 }}>
                          Assigned
                        </span>
                      )}
                    </td>

                    {/* Pre-Test Score */}
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center', fontSize: '0.82rem' }}>
                      {rec.preTestScore !== null ? (
                        <span style={{ fontWeight: 600, color: '#334155' }}>
                          {rec.preTestScore}%
                        </span>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Post-Test Score */}
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center', fontSize: '0.82rem' }}>
                      {rec.postTestScore !== null ? (
                        <span
                          style={{
                            fontWeight: 700,
                            color: rec.postTestScore >= 70 ? '#059669' : '#dc2626',
                          }}
                        >
                          {rec.postTestScore}%
                        </span>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>

                    {/* Certificate */}
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center', fontSize: '0.8rem' }}>
                      {rec.verificationToken || rec.certificateNumber || isCompleted || rec.passed ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                          {rec.verificationToken ? (
                            <a
                              href={`/verify/${rec.verificationToken}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.25rem 0.6rem',
                                borderRadius: '6px',
                                background: '#ecfdf5',
                                color: '#047857',
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                border: '1px solid #a7f3d0',
                                textDecoration: 'none',
                              }}
                              title={`Click to view and download official certificate #${rec.certificateNumber || ''}`}
                            >
                              View Certificate
                            </a>
                          ) : rec.certificateNumber ? (
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '0.2rem 0.5rem',
                                borderRadius: '4px',
                                background: '#f0fdf4',
                                color: '#15803d',
                                fontWeight: 600,
                                fontSize: '0.75rem',
                                border: '1px solid #bbf7d0',
                              }}
                              title={`Certificate No: ${rec.certificateNumber}`}
                            >
                              {rec.certificateNumber}
                            </span>
                          ) : (
                            <span style={{ color: '#059669', fontSize: '0.75rem', fontWeight: 600 }}>Issued</span>
                          )}

                          <button
                            type="button"
                            disabled={resendingKey === `${rec.userId}_${rec.courseId}`}
                            onClick={() => handleResendEmail(rec.userId, rec.courseId, rec.name, rec.email)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: '0.2rem 0.5rem',
                              borderRadius: '4px',
                              background: '#ffffff',
                              color: '#475569',
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              border: '1px solid #cbd5e1',
                              cursor: resendingKey === `${rec.userId}_${rec.courseId}` ? 'not-allowed' : 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                            title={`Send official certificate download link directly to ${rec.email}`}
                          >
                            {resendingKey === `${rec.userId}_${rec.courseId}` ? 'Sending...' : 'Send Email'}
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>Pending</span>
                      )}
                    </td>

                    {/* Completed Date */}
                    <td style={{ padding: '0.85rem 1.25rem', textAlign: 'right', fontSize: '0.8rem', color: '#64748b' }}>
                      {rec.completedAt ? (
                        new Date(rec.completedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      ) : (
                        <span style={{ color: '#cbd5e1' }}>—</span>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div
        style={{
          padding: '1rem 1.5rem',
          borderTop: '1px solid #f1f5f9',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.85rem',
          color: '#64748b',
        }}
      >
        <div>
          Showing <strong>{filteredRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong> to{' '}
          <strong>{Math.min(currentPage * pageSize, filteredRecords.length)}</strong> of{' '}
          <strong>{filteredRecords.length}</strong> officers
          {filteredRecords.length !== totalCount && ` (filtered from ${totalCount} total)`}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: currentPage <= 1 ? '#f8fafc' : '#ffffff',
              color: currentPage <= 1 ? '#cbd5e1' : '#334155',
              fontWeight: 600,
              cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
            }}
          >
            ← Previous
          </button>
          <span>
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: currentPage >= totalPages ? '#f8fafc' : '#ffffff',
              color: currentPage >= totalPages ? '#cbd5e1' : '#334155',
              fontWeight: 600,
              cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
            }}
          >
            Next →
          </button>
        </div>
      </div>
    </section>
  )
}
