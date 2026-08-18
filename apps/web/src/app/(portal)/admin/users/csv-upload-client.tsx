'use client'

import { useState, useRef } from 'react'

import { bulkCreateUsersAction } from '@/modules/users/actions'

export function CsvUploadClient() {
  const [isUploading, setIsUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const text = await file.text()
      const rows = text.split('\n').map(row => row.trim()).filter(row => row.length > 0)
      
      if (rows.length < 2) {
        throw new Error('CSV must contain a header row and at least one user row.')
      }

      // Expected format: name, email, role, department, title
      const headers = rows[0].toLowerCase().split(',').map(h => h.trim())
      
      const expectedHeaders = ['name', 'email', 'role', 'department']
      for (const req of expectedHeaders) {
        if (!headers.includes(req)) {
          throw new Error(`CSV is missing required header: ${req}`)
        }
      }

      const nameIdx = headers.indexOf('name')
      const emailIdx = headers.indexOf('email')
      const roleIdx = headers.indexOf('role')
      const deptIdx = headers.indexOf('department')
      const titleIdx = headers.indexOf('title')

      const usersData = []
      for (let i = 1; i < rows.length; i++) {
        const columns = rows[i].split(',').map(c => c.trim())
        if (columns.length < 4) continue // Skip invalid rows
        
        usersData.push({
          name: columns[nameIdx],
          email: columns[emailIdx],
          role: columns[roleIdx].toUpperCase() as any, // LEARNER, SUPERVISOR, etc
          department: columns[deptIdx],
          title: titleIdx !== -1 ? columns[titleIdx] : '',
        })
      }

      const response = await bulkCreateUsersAction(usersData)
      
      if (response.success) {
        setSuccessMsg(`Successfully imported ${response.createdCount} users.`)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      } else {
        setErrorMsg((response as any).message || 'Bulk upload failed.')
      }

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to read CSV file.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="premium-glass-form" style={{ marginTop: '1rem', padding: '1.5rem', border: '1px dashed #cbd5e1', borderRadius: '12px', background: '#f8fafc' }}>
      <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#0f172a' }}>Bulk Import via CSV</h4>
      <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
        Upload a CSV file with columns: <strong>name, email, role, department, title</strong>.
        Roles must be one of: LEARNER, SUPERVISOR, ADMIN, AUDITOR.
      </p>
      
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <input 
          type="file" 
          accept=".csv" 
          ref={fileInputRef}
          onChange={handleFileUpload}
          disabled={isUploading}
          style={{ padding: '0.5rem', background: 'white', borderRadius: '6px', border: '1px solid #e2e8f0' }}
        />
        {isUploading && <span style={{ fontSize: '0.85rem', color: '#059669', fontWeight: 600 }}>Processing...</span>}
      </div>

      {errorMsg && (
        <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fef2f2', color: '#dc2626', borderRadius: '6px', fontSize: '0.85rem' }}>
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#ecfdf5', color: '#059669', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 600 }}>
          {successMsg}
        </div>
      )}
    </div>
  )
}
