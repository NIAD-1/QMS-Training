'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'

type PublishedCourse = {
  id: string
  code: string
  title: string
  status?: string
}

type AggregatedResults = {
  total: number
  created: number
  existing: number
  assigned: number
  emailsSent: number
  errors: string[]
}

type StaffRecipient = {
  email: string
  name?: string
  department?: string
}

const BATCH_SIZE = 10
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

function getStaffInstructionsText(code: string, courseCode?: string, courseTitle?: string) {
  const courseHeader = courseTitle
    ? `${courseCode ? `${courseCode} — ` : ''}${courseTitle}`
    : courseCode || 'Mandatory NAFDAC QMS Training'

  return `🏛️ NATIONAL AGENCY FOR FOOD AND DRUG ADMINISTRATION AND CONTROL (NAFDAC)
QUALITY MANAGEMENT SYSTEM (QMS) TRAINING PORTAL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MEMORANDUM: INVITATION TO COMPLETE MANDATORY TRAINING

Dear Officer,

You are hereby invited and required to complete the following mandatory QMS training course on the official NAFDAC Training Portal:

📚 COURSE: ${courseHeader}
🔗 DIRECT ENROLLMENT LINK: https://qlms.netlify.app/login?invite=${code}
🔑 INVITE CODE: ${code}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 STEP-BY-STEP INSTRUCTIONS ON HOW TO USE THE SITE:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

STEP 1: ACTIVATE YOUR ACCOUNT WITH YOUR INVITE CODE
1. Click the direct link above or visit: https://qlms.netlify.app/login
2. Select the "First-Time Activation" tab (auto-filled if using direct link).
3. Enter your official NAFDAC email address (e.g. name.surname@nafdac.gov.ng).
4. Create a secure personal password (minimum 8 characters, at least 1 uppercase letter and 1 number).
5. Click "Activate & Sign In".

STEP 1: ACCESS YOUR DASHBOARD
• Your assigned course will appear under "Assigned Training".
• Click "Start Course Now".

STEP 2: COMPLETE THE PRE-TEST (DIAGNOSTIC)
• Complete the brief diagnostic Pre-Test assessment.
• Submitting the Pre-Test automatically unlocks the training module.

STEP 3: STUDY THE TRAINING MODULE
• Watch the instructional video lecture and review the official SOP presentation slides.
• Lesson progress will reach 100% upon study completion.

STEP 4: PASS THE FINAL POST-TEST
• Click "Proceed to Final Post-Test".
• Complete the mastery assessment questions (pass score 70% or higher).

STEP 5: EARN & DOWNLOAD YOUR OFFICIAL CERTIFICATE 🎓
• Immediately upon passing, your official Certificate of Completion is issued with a unique audit verification number.
• Download or print your certificate directly from the "Certificates" tab.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PORTAL SUPPORT:
If you experience any difficulties, contact the QMS Secretariat at:
Email: qms.office@nafdac.gov.ng | Portal: https://qlms.netlify.app
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
}

export default function BulkInvitePage() {
  const [emails, setEmails] = useState('')
  const [staffList, setStaffList] = useState<StaffRecipient[]>([])
  const [courseId, setCourseId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState<{ current: number; total: number; percent: number } | null>(null)
  const [result, setResult] = useState<AggregatedResults | null>(null)
  const [completedInviteCode, setCompletedInviteCode] = useState<string | null>(null)
  const [completedCourseTitle, setCompletedCourseTitle] = useState<string | null>(null)
  const [completedCourseCode, setCompletedCourseCode] = useState<string | null>(null)
  const [customInviteCode, setCustomInviteCode] = useState('')
  const [copyNotice, setCopyNotice] = useState('')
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
    .map((e) => e.trim().toLowerCase().replace(/["';,()<>]/g, ''))
    .filter((e) => EMAIL_REGEX.test(e))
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

      // Attempt CSV table parse first
      const lines = text.split(/\r\n|\n|\r/).map((l) => l.trim()).filter((l) => l.length > 0)
      const parsedStaff: StaffRecipient[] = []

      if (lines.length > 1 && (lines[0].includes(',') || lines[0].includes(';') || lines[0].includes('\t'))) {
        const delimiter = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ','
        const headers = lines[0].toLowerCase().split(delimiter).map((h) => h.replace(/["']/g, '').trim())

        const emailIdx = headers.findIndex((h) => h.includes('email') || h.includes('mail'))
        const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('officer') || h.includes('staff'))
        const deptIdx = headers.findIndex((h) => h.includes('dept') || h.includes('department') || h.includes('directorate') || h.includes('unit'))

        if (emailIdx !== -1) {
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(delimiter).map((c) => c.replace(/["']/g, '').trim())
            const emailVal = cols[emailIdx]?.toLowerCase()
            if (emailVal && emailVal.includes('@')) {
              parsedStaff.push({
                email: emailVal,
                name: nameIdx !== -1 && cols[nameIdx] ? cols[nameIdx] : undefined,
                department: deptIdx !== -1 && cols[deptIdx] ? cols[deptIdx] : undefined,
              })
            }
          }
        }
      }

      if (parsedStaff.length > 0) {
        const uniqueMap = new Map<string, StaffRecipient>()
        parsedStaff.forEach((s) => uniqueMap.set(s.email, s))
        const uniqueList = Array.from(uniqueMap.values())

        setStaffList(uniqueList)
        setEmails(uniqueList.map((s) => s.email).join('\n'))
        setFileMsg(`✅ Loaded ${uniqueList.length} staff records (with names & departments) from "${file.name}"`)
      } else {
        const found = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)
        if (found && found.length > 0) {
          const unique = Array.from(new Set(found.map((e) => e.toLowerCase())))
          const basicStaff = unique.map((em) => ({ email: em }))
          setStaffList(basicStaff)
          setEmails(unique.join('\n'))
          setFileMsg(`✅ Loaded ${unique.length} email address${unique.length !== 1 ? 'es' : ''} from "${file.name}"`)
        } else {
          setFileMsg('⚠️ No valid email addresses found in the selected file.')
        }
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }

    reader.readAsText(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (parsedEmails.length === 0) return

    setLoading(true)
    setResult(null)
    setCompletedInviteCode(null)
    setCompletedCourseTitle(null)
    setCompletedCourseCode(null)
    setCopyNotice('')
    setError('')
    setProgress({ current: 0, total: parsedEmails.length, percent: 0 })

    const aggregated: AggregatedResults = {
      total: parsedEmails.length,
      created: 0,
      existing: 0,
      assigned: 0,
      emailsSent: 0,
      errors: [],
    }

    // Determine payload: structured recipients if available, otherwise email strings
    const itemsToSend: (string | StaffRecipient)[] = staffList.length === parsedEmails.length
      ? staffList
      : parsedEmails

    const batches: (string | StaffRecipient)[][] = []
    for (let i = 0; i < itemsToSend.length; i += BATCH_SIZE) {
      batches.push(itemsToSend.slice(i, i + BATCH_SIZE))
    }

    let processedSoFar = 0

    try {
      for (let bIndex = 0; bIndex < batches.length; bIndex++) {
        const batch = batches[bIndex]

        try {
          let response: Response | null = null
          let lastErr: any = null

          for (let attempt = 1; attempt <= 2; attempt++) {
            try {
              response = await fetch('/api/admin/bulk-invite-batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  emails: batch,
                  courseId: courseId || null,
                  dueAt: dueAt || null,
                  inviteCode: customInviteCode.trim() || undefined,
                }),
              })

              if (response.ok) {
                break
              }

              // On 5xx server error, wait briefly and retry once
              if (response.status >= 500 && attempt === 1) {
                await new Promise((res) => setTimeout(res, 1500))
                continue
              }

              const errJson = await response.json().catch(() => ({}))
              throw new Error(errJson.error || `Server error (${response.status}) on batch ${bIndex + 1}`)
            } catch (fetchErr: any) {
              lastErr = fetchErr
              if (attempt === 1) {
                await new Promise((res) => setTimeout(res, 1500))
              } else {
                throw lastErr
              }
            }
          }

          if (!response || !response.ok) {
            throw lastErr || new Error(`Server error on batch ${bIndex + 1}`)
          }

          const data = await response.json()
          if (data.results) {
            aggregated.created += data.results.created || 0
            aggregated.existing += data.results.existing || 0
            aggregated.assigned += data.results.assigned || 0
            aggregated.emailsSent += data.results.emailsSent || 0
            if (Array.isArray(data.results.errors)) {
              aggregated.errors.push(...data.results.errors)
            }
          }
          if (data.batchInviteCode) {
            setCompletedInviteCode(data.batchInviteCode)
          }
          if (data.courseTitle) {
            setCompletedCourseTitle(data.courseTitle)
          }
          if (data.courseCode) {
            setCompletedCourseCode(data.courseCode)
          }
        } catch (batchErr: any) {
          const batchEmails = batch.map((item: any) => (typeof item === 'string' ? item : item?.email || '')).join(', ')
          aggregated.errors.push(`Batch ${bIndex + 1} (${batchEmails}): ${batchErr?.message || 'Failed'}`)
        }

        processedSoFar += batch.length
        const currentPercent = Math.min(100, Math.round((processedSoFar / parsedEmails.length) * 100))
        setProgress({
          current: processedSoFar,
          total: parsedEmails.length,
          percent: currentPercent,
        })
      }

      setResult(aggregated)
      setEmails('')
      setFileMsg('')
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred during bulk invite.')
    } finally {
      setLoading(false)
      setProgress(null)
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
            Paste staff email addresses or upload a file. Accounts will be automatically provisioned, mandatory courses assigned, and email invitations sent without timeouts.
          </p>
        </div>
      </header>

      {/* Progress Bar (while active) */}
      {loading && progress && (
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: '12px',
          marginBottom: '2rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>
              Enrolling staff & sending invitations… Please keep this page open.
            </span>
            <span style={{ fontWeight: 800, color: '#059669', fontSize: '1.1rem' }}>
              {progress.current} / {progress.total} ({progress.percent}%)
            </span>
          </div>
          <div style={{ width: '100%', height: '12px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${progress.percent}%`,
                height: '100%',
                backgroundColor: '#059669',
                borderRadius: '999px',
                transition: 'width 0.3s ease-in-out',
              }}
            />
          </div>
        </div>
      )}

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
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669' }}>{result.total}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>Total Processed</div>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0369a1' }}>{result.created}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>New Accounts Created</div>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#7c3aed' }}>{result.assigned}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>Courses Assigned</div>
            </div>
            <div style={{ backgroundColor: '#ffffff', borderRadius: '10px', padding: '1rem', border: '1px solid #d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669' }}>{result.emailsSent}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>Emails Dispatched</div>
            </div>
          </div>
          {result.errors.length > 0 && (
            <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.85rem', marginTop: '0.75rem' }}>
              <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#991b1b', margin: '0 0 0.4rem' }}>
                ⚠️ {result.errors.length} issue(s) reported:
              </p>
              {result.errors.map((err: string, i: number) => (
                <p key={i} style={{ fontSize: '0.8rem', color: '#7f1d1d', margin: '0.2rem 0' }}>{err}</p>
              ))}
            </div>
          )}

          {completedInviteCode && (
            <div style={{
              marginTop: '1.25rem',
              padding: '1.5rem',
              backgroundColor: '#ffffff',
              border: '2px solid #059669',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(5, 150, 105, 0.08)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#065f46', backgroundColor: '#ecfdf5', padding: '0.25rem 0.6rem', borderRadius: '4px', border: '1px solid #a7f3d0' }}>
                    🔑 Course Access Code & Direct Link
                  </span>
                  <h4 style={{ margin: '0.4rem 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                    {completedCourseCode ? `${completedCourseCode} — ` : ''}{completedCourseTitle || 'Mandatory QMS Training'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const memo = getStaffInstructionsText(completedInviteCode, completedCourseCode || undefined, completedCourseTitle || undefined)
                    navigator.clipboard.writeText(memo)
                    setCopyNotice('✓ Copied complete staff instructions to clipboard! Paste into Email, WhatsApp, or Memo.')
                    setTimeout(() => setCopyNotice(''), 6000)
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.65rem 1.25rem',
                    backgroundColor: '#0f6c4e',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(15, 108, 78, 0.25)',
                  }}
                >
                  📑 Copy Complete Staff Instructions (Email / WhatsApp / Memo)
                </button>
              </div>

              {copyNotice && (
                <div style={{ padding: '0.65rem 1rem', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', color: '#065f46', fontSize: '0.85rem', fontWeight: 700, marginBottom: '1rem' }}>
                  {copyNotice}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    🔑 Invite Code
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
                    <code style={{ fontSize: '1.25rem', fontWeight: 800, color: '#065f46', backgroundColor: '#ecfdf5', padding: '0.25rem 0.6rem', borderRadius: '6px', border: '1px solid #a7f3d0', letterSpacing: '0.05em' }}>
                      {completedInviteCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(completedInviteCode)
                        setCopyNotice(`✓ Copied code ${completedInviteCode}`)
                        setTimeout(() => setCopyNotice(''), 3000)
                      }}
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff', cursor: 'pointer' }}
                    >
                      Copy Code
                    </button>
                  </div>
                </div>

                <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    🔗 Direct Enrollment Link
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
                    <input
                      type="text"
                      readOnly
                      value={`https://qlms.netlify.app/login?invite=${completedInviteCode}`}
                      style={{ width: '100%', fontSize: '0.8rem', padding: '0.35rem 0.5rem', backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', color: '#334155' }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`https://qlms.netlify.app/login?invite=${completedInviteCode}`)
                        setCopyNotice('✓ Copied direct link to clipboard')
                        setTimeout(() => setCopyNotice(''), 3000)
                      }}
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff', cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      Copy Link
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '0.85rem', padding: '0.75rem 1rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', fontSize: '0.85rem', color: '#166534' }}>
                ℹ️ <strong>Staff Activation:</strong> All officers must activate their account on the <strong>First-Time Activation</strong> tab using their official email and this Invite Code (or the direct link) to create their password and access their course.
              </div>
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
                Supports comma, semicolon, space, or newline separated emails. Automatically de-duplicated.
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
                    {c.code} — {c.title}{c.status === 'DRAFT' ? ' (Draft)' : ''}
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

            <div>
              <label htmlFor="customInviteCode" style={{ display: 'block', fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.9rem', color: '#0f172a' }}>
                Batch Invite Code
              </label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input
                  id="customInviteCode"
                  type="text"
                  placeholder="Auto-random (e.g. QMS-7FA3B9)"
                  value={customInviteCode}
                  onChange={(e) => setCustomInviteCode(e.target.value.toUpperCase())}
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '0.75rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    backgroundColor: '#fff',
                    fontFamily: 'monospace',
                    letterSpacing: '0.05em',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const rndHex = Math.random().toString(16).substring(2, 8).toUpperCase()
                    setCustomInviteCode(`QMS-${rndHex}`)
                  }}
                  disabled={loading}
                  title="Roll a fresh unique random code"
                  style={{
                    padding: '0.5rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f1f5f9',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  🎲 Roll
                </button>
              </div>
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', marginTop: '0.35rem' }}>
                Leave blank to auto-generate a fresh, unique random cryptographic code.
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
                Processing in batches… ({progress ? `${progress.percent}%` : 'Starting'})
              </>
            ) : (
              `🚀 Enroll & Send Invitations to ${emailCount} Staff`
            )}
          </button>
        </form>
      </section>

      {/* Email Preview Accordion */}
      <section style={{ backgroundColor: '#f0fdf4', borderRadius: '12px', padding: '1.25rem 1.5rem', marginTop: '1.5rem', border: '1px solid #bbf7d0' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#065f46', margin: '0 0 0.5rem' }}>
          📧 What Staff Will Receive in Their Email:
        </h3>
        <p style={{ fontSize: '0.85rem', color: '#166534', margin: '0 0 0.75rem' }}>
          Every invited staff member receives an official NAFDAC invitation containing:
        </p>
        <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '1rem', fontSize: '0.85rem', color: '#334155' }}>
          <p style={{ margin: '0 0 0.4rem', fontWeight: 700, color: '#0f2d59' }}>🏛️ Official NAFDAC QMS Training Invitation</p>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', lineHeight: 1.7 }}>
            <li><strong>Assigned Training Title:</strong> The exact course you selected above.</li>
            <li><strong>Step 1 (Login):</strong> Direct link to access the portal at <code>qlms.netlify.app</code> with their NAFDAC email.</li>
            <li><strong>Step 2 (Pre-Test):</strong> Complete the diagnostic pre-test assessment to unlock the lesson.</li>
            <li><strong>Step 3 (Study):</strong> Watch the video lecture and review the SOP presentation slides.</li>
            <li><strong>Step 4 (Post-Test):</strong> Pass the final mastery post-test assessment (70%+).</li>
            <li><strong>Step 5 (Certificate):</strong> Auto-generated NAFDAC Certificate of Completion with verification ID.</li>
          </ul>
        </div>
      </section>

      {/* Info card */}
      <section style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '1.5rem', marginTop: '1.5rem', border: '1px solid #e2e8f0' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a' }}>
          💡 High-Volume Resilient Processing:
        </h3>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.9rem', lineHeight: 1.9, color: '#475569' }}>
          <li><strong>Zero Timeouts:</strong> Staff invitations are processed in background batches of 10, preventing serverless timeouts regardless of list size.</li>
          <li><strong>Auto-Creation:</strong> Any email not already registered has an active account automatically created.</li>
          <li><strong>Instant Enrollment:</strong> Mandatory training is assigned immediately to their learning record.</li>
          <li><strong>Email Invitation:</strong> Official NAFDAC invitation emails are dispatched with login link and instructions.</li>
          <li><strong>Dashboard Ready:</strong> When staff sign in at <a href="https://qlms.netlify.app" target="_blank" rel="noreferrer" style={{ color: '#059669', fontWeight: 600 }}>qlms.netlify.app</a>, the course is waiting under <strong>&quot;My Assigned Training&quot;</strong>.</li>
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
