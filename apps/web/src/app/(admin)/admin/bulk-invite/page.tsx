'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { bulkInviteStaffAction } from '@/modules/admin/actions'

type PublishedCourse = {
  id: string
  code: string
  title: string
}

export default function BulkInvitePage() {
  const [emails, setEmails] = useState('')
  const [courseId, setCourseId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')
  const [fileMsg, setFileMsg] = useState('')
  const [courses, setCourses] = useState<PublishedCourse[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/courses/published')
      .then((res) => res.json())
      .then((data) => setCourses(data.courses || []))
      .catch(() => {})
  }, [])

  const parsedEmails = emails
    .split(/[,;\n\r\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes('@'))
    .filter((v, i, arr) => arr.indexOf(v) === i)

  const emailCount = parsedEmails.length

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setFileMsg('')
    const reader = new FileReader()

    reader.onload = (evt) => {
      const text = evt.target?.result as string
      if (!text) return

      // Extract all email patterns from file text regardless of formatting
      const found = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)

      if (found && found.length > 0) {
        const unique = Array.from(new Set(found.map((e) => e.toLowerCase())))
        setEmails((prev) => {
          const existingList = prev
            .split(/[,;\n\r\s]+/)
            .map((e) => e.trim().toLowerCase())
            .filter((e) => e.includes('@'))

          const merged = Array.from(new Set([...existingList, ...unique]))
          return merged.join('\n')
        })
        setFileMsg(`✅ Loaded ${unique.length} email address${unique.length !== 1 ? 'es' : ''} from "${file.name}"`)
      } else {
        setFileMsg('⚠️ No valid email addresses found in the selected file.')
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }

    reader.readAsText(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setResult(null)
    setError('')

    try {
      const formData = new FormData()
      formData.set('emails', emails)
      if (courseId) formData.set('courseId', courseId)
      if (dueAt) formData.set('dueAt', dueAt)

      const res = await bulkInviteStaffAction(formData)

      if (res.success) {
        setResult(res)
        setEmails('')
        setFileMsg('')
      } else {
        setError(res.error || 'Bulk invite failed.')
      }
    } catch (err) {
      setError('An unexpected error occurred.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-page" style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Top Navigation Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link
          href="/admin"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#059669', textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem' }}
        >
          ← Back to Admin
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <span style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#0f6c4e', color: '#fff', fontWeight: 600, fontSize: '0.85rem' }}>
            📨 Bulk Staff Invite
          </span>
          <Link
            href="/admin/invite-codes"
            style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#e2e8f0', color: '#334155', textDecoration: 'none', fontWeight: 600, fontSize: '0.85rem' }}
          >
            🔑 Invite Codes
          </Link>
          <Link
            href="/admin/users"
            style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#e2e8f0', color: '#334155', textDecoration: 'none', fontWeight: 600, fontSize: '0.85rem' }}
          >
            👥 Staff Directory
          </Link>
        </div>
      </div>

      <header className="admin-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.4rem' }}>
            📨 Bulk Staff Invitation & Course Enrollment
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
            Paste staff email addresses or upload a file. Accounts will be automatically provisioned, mandatory courses assigned, and email invitations sent.
          </p>
        </div>
      </header>

      {/* Results Banner */}
      {result && (
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#f0fdf4',
          border: '1px solid #86efac',
          borderRadius: '12px',
          marginBottom: '2rem',
        }}>
          <h3 style={{ color: '#065f46', margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 700 }}>
            🎉 Bulk Invitation Completed!
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669' }}>{result.results.total}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>Total Processed</div>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0369a1' }}>{result.results.created}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>New Accounts Created</div>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#7c3aed' }}>{result.results.assigned}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>Courses Assigned</div>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669' }}>{result.results.emailsSent}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>Emails Dispatched</div>
            </div>
          </div>
          {result.results.errors.length > 0 && (
            <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.85rem', marginTop: '0.75rem' }}>
              <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#991b1b', margin: '0 0 0.4rem' }}>
                ⚠️ {result.results.errors.length} error(s) during processing:
              </p>
              {result.results.errors.map((err: string, i: number) => (
                <p key={i} style={{ fontSize: '0.8rem', color: '#7f1d1d', margin: '0.2rem 0' }}>{err}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div style={{ padding: '1rem 1.25rem', borderRadius: '10px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', marginBottom: '1.5rem', fontWeight: 600 }}>
          ⚠️ {error}
        </div>
      )}

      {/* Main Invite Form */}
      <section style={{ backgroundColor: 'white', borderRadius: '14px', padding: '2rem', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
        <form onSubmit={handleSubmit}>
          {/* Email input header with File Upload button */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <label htmlFor="emails" style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                Staff Email Addresses
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <input
                  type="file"
                  accept=".csv,.txt,.tsv"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                  id="csv-file-input"
                />
                <label
                  htmlFor="csv-file-input"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.45rem 0.85rem',
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: '#334155',
                    cursor: 'pointer',
                  }}
                >
                  📁 Upload CSV / Text File
                </label>
                {emails.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setEmails(''); setFileMsg('') }}
                    style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {fileMsg && (
              <p style={{ fontSize: '0.85rem', color: fileMsg.startsWith('✅') ? '#059669' : '#b45309', fontWeight: 600, margin: '0 0 0.5rem' }}>
                {fileMsg}
              </p>
            )}

            <textarea
              id="emails"
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              placeholder={`Paste staff email addresses here, separated by commas, spaces, or newlines:\n\nofficer1@nafdac.gov.ng\nofficer2@nafdac.gov.ng\nofficer3@nafdac.gov.ng\n...`}
              rows={9}
              required
              disabled={loading}
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.95rem',
                fontFamily: 'monospace',
                lineHeight: 1.6,
                resize: 'vertical',
                backgroundColor: loading ? '#f8fafc' : '#fff',
                outline: 'none',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                Supports comma, semicolon, space, or newline separated emails.
              </span>
              {emailCount > 0 && (
                <span style={{ fontSize: '0.85rem', color: '#059669', fontWeight: 700, backgroundColor: '#ecfdf5', padding: '0.2rem 0.6rem', borderRadius: '999px', border: '1px solid #a7f3d0' }}>
                  📊 {emailCount} valid recipient{emailCount !== 1 ? 's' : ''} detected
                </span>
              )}
            </div>
          </div>

          {/* Options: Course selection and Due Date */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem', padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div>
              <label htmlFor="courseId" style={{ display: 'block', fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.9rem', color: '#0f172a' }}>
                Course to Assign
              </label>
              <select
                id="courseId"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.95rem',
                  backgroundColor: '#fff',
                }}
              >
                <option value="">All Mandatory Courses (includes RAC-101)</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', marginTop: '0.35rem' }}>
                Select a specific course, or leave on &quot;All Mandatory Courses&quot;
              </span>
            </div>

            <div>
              <label htmlFor="dueAt" style={{ display: 'block', fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.9rem', color: '#0f172a' }}>
                Completion Deadline
              </label>
              <input
                id="dueAt"
                type="date"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.95rem',
                  backgroundColor: '#fff',
                }}
              />
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', marginTop: '0.35rem' }}>
                Default: 30 days from today (or course standard)
              </span>
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading || emailCount === 0}
            style={{
              width: '100%',
              padding: '1rem 1.5rem',
              borderRadius: '10px',
              backgroundColor: loading || emailCount === 0 ? '#94a3b8' : '#0f6c4e',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1.05rem',
              border: 'none',
              cursor: loading || emailCount === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.6rem',
              transition: 'background-color 0.2s',
            }}
          >
            {loading ? (
              <>
                <span style={{ display: 'inline-block', width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                Enrolling & Dispatching Invitations ({emailCount} staff)…
              </>
            ) : (
              `🚀 Enroll & Send Invitations to ${emailCount} Staff`
            )}
          </button>
        </form>
      </section>

      {/* Info card */}
      <section style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '1.5rem', marginTop: '2rem', border: '1px solid #e2e8f0' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a' }}>
          💡 What Happens Next:
        </h3>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.9rem', lineHeight: 1.9, color: '#475569' }}>
          <li><strong>Auto-Creation:</strong> Any email not already registered has an active account automatically created.</li>
          <li><strong>Instant Enrollment:</strong> Mandatory training (RAC-101) is assigned immediately to their learning record.</li>
          <li><strong>Email Invitation:</strong> An official NAFDAC invitation email is dispatched with direct portal link and instructions.</li>
          <li><strong>Dashboard Ready:</strong> When the staff member signs in at <a href="https://qlms.netlify.app" target="_blank" rel="noreferrer" style={{ color: '#059669', fontWeight: 600 }}>qlms.netlify.app</a>, the course is waiting under <strong>&quot;My Assigned Training&quot;</strong> ready to start.</li>
        </ul>
      </section>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
