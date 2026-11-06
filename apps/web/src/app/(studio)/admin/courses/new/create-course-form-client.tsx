'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createCourseAction } from '@/modules/admin/actions'
import { uploadVideoDirectToFirebase } from '@/lib/direct-video-upload'

const MAX_FILE_SIZE_MB = 50
const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

const FILE_TYPE_LABELS: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/vnd.ms-powerpoint': 'PowerPoint (Legacy)',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
  'application/msword': 'Word (Legacy)',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word'
}

type StaffMember = {
  id: string
  name: string
  email: string
  department?: string | null
}

type Props = {
  allStaff?: StaffMember[]
}

export function CreateCourseFormClient({ allStaff = [] }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // First & Primary Decision: Course Format
  const [courseFormat, setCourseFormat] = useState<'STANDARD' | 'LIVE'>('STANDARD')
  const [liveStep, setLiveStep] = useState(0)

  // Shared Course Form states
  const [code, setCode] = useState('')
  const [category, setCategory] = useState('Quality Management')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [objectivesText, setObjectivesText] = useState('')
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [sessionVisibility, setSessionVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')

  // Live Course Specific States
  const [liveOrganizerName, setLiveOrganizerName] = useState('')
  const [liveStartsAt, setLiveStartsAt] = useState('')
  const [liveEndsAt, setLiveEndsAt] = useState('')
  const [liveDeliveryMode, setLiveDeliveryMode] = useState<'WEBRTC' | 'TEAMS' | 'STREAM'>('WEBRTC')
  const [liveTeamsJoinUrl, setLiveTeamsJoinUrl] = useState('')
  const [liveStreamUrl, setLiveStreamUrl] = useState('')
  const [liveAttendanceCode, setLiveAttendanceCode] = useState('')
  const [liveMaxParticipants, setLiveMaxParticipants] = useState('')
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([])
  const [liveManualEmails, setLiveManualEmails] = useState('')
  const [staffSearchQuery, setStaffSearchQuery] = useState('')

  // Standard Course Specific States
  const [moduleTitles, setModuleTitles] = useState<string[]>([
    'Module 1: Course Introduction & Overview',
    'Module 2: Core Protocols & SOP Guidelines'
  ])
  const [initialLessonTitle, setInitialLessonTitle] = useState('Introduction & Learning Objectives')
  const [initialLessonType, setInitialLessonType] = useState('READING')
  const [initialLessonBody, setInitialLessonBody] = useState('')
  const [initialStreamEmbedUrl, setInitialStreamEmbedUrl] = useState('')
  const [initialDurationMinutes, setInitialDurationMinutes] = useState('15')

  // Presentation parsing and uploading states
  const [presentationFile, setPresentationFile] = useState<File | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isVideoUploading, setIsVideoUploading] = useState(false)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [parsedSections, setParsedSections] = useState<any[] | null>(null)

  // Staff Search & Selection Filter for Private Live Sessions
  const filteredStaff = allStaff.filter((s) => {
    const q = staffSearchQuery.toLowerCase()
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.department && s.department.toLowerCase().includes(q))
    )
  })

  const handleToggleStaff = (staffId: string) => {
    setSelectedStaffIds((prev) =>
      prev.includes(staffId) ? prev.filter((id) => id !== staffId) : [...prev, staffId]
    )
  }

  const handleSelectAllFilteredStaff = () => {
    const ids = filteredStaff.map((s) => s.id)
    setSelectedStaffIds((prev) => Array.from(new Set([...prev, ...ids])))
  }

  const handleDeselectAllStaff = () => {
    setSelectedStaffIds([])
  }

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsVideoUploading(true)
    setVideoUploadProgress(5)
    setErrorMsg(null)

    try {
      const result = await uploadVideoDirectToFirebase(file, (percent) => {
        setVideoUploadProgress(percent)
      })

      setVideoUploadProgress(100)
      setInitialStreamEmbedUrl(result.url)
      setSuccessMsg(`Video "${file.name}" uploaded directly to Firebase Storage.`)
      if (!initialLessonTitle || initialLessonTitle === 'Introduction & Learning Objectives') {
        setInitialLessonTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Video upload failed.')
    } finally {
      setIsVideoUploading(false)
    }
  }

  const handleAddModule = () => {
    setModuleTitles(prev => [...prev, `Module ${prev.length + 1}: Module Title`])
  }

  const handleRemoveModule = (index: number) => {
    if (moduleTitles.length <= 1) return
    setModuleTitles(prev => prev.filter((_, i) => i !== index))
  }

  const handleModuleTitleChange = (index: number, val: string) => {
    setModuleTitles(prev => prev.map((t, i) => i === index ? val : t))
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setPresentationFile(file)
    setParsedSections(null)
    setErrorMsg(null)

    if (file) {
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ""))
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (courseFormat === 'LIVE' && liveStep < 2) {
      advanceLiveStep()
      return
    }

    if (!code.trim() || !title.trim() || !description.trim()) {
      alert('Please fill out all required course fields (Course Code, Title, and Description).')
      return
    }

    if (courseFormat === 'LIVE') {
      if (!liveStartsAt) {
        alert('Please select a Start Date & Time for this Live Interactive Course.')
        return
      }
      if (!liveEndsAt) {
        alert('Please select an expected End Time for this Live Interactive Course.')
        return
      }
      if (new Date(liveEndsAt) <= new Date(liveStartsAt)) {
        alert('The expected End Time must be after the Start Time.')
        return
      }
      if (liveDeliveryMode === 'TEAMS' && !liveTeamsJoinUrl.trim()) {
        alert('Please provide the Microsoft Teams meeting URL.')
        return
      }
      if (liveDeliveryMode === 'STREAM' && !liveStreamUrl.trim()) {
        alert('Please provide the Live Stream broadcast URL.')
        return
      }
    }

    startTransition(async () => {
      try {
        const formData = new FormData()
        formData.append('code', code.trim().toUpperCase())
        formData.append('category', category.trim())
        formData.append('title', title.trim())
        formData.append('description', description.trim())
        formData.append('objectives', objectivesText.trim())
        formData.append('visibility', courseFormat === 'LIVE' ? 'PUBLIC' : visibility)
        formData.append('courseFormat', courseFormat)

        if (courseFormat === 'LIVE') {
          // Pre-seed default curriculum structure for live courses so they are fully valid
          formData.append('moduleTitle_0', 'Module 1: Live Interactive Workshop & Materials')
          formData.append('initialLessonTitle', 'Classroom Orientation & Joining Guide')
          formData.append('initialLessonType', 'READING')
          formData.append('initialDurationMinutes', '60')
          const formattedDate = liveStartsAt && !isNaN(new Date(liveStartsAt).getTime())
            ? new Date(liveStartsAt).toLocaleString('en-GB')
            : 'Scheduled Date TBA'
          formData.append(
            'initialLessonBody',
            `<p>Welcome to <strong>${title}</strong>. This course includes a live interactive masterclass scheduled for <strong>${formattedDate}</strong>.</p><p>You can enter the virtual classroom with camera and microphone by clicking the <strong>Live Training</strong> tab on your dashboard or directly via your email invitation.</p>`
          )

          // Live session configuration
          formData.append('liveTitle', `${title} - Live Masterclass`)
          formData.append('liveSummary', description.slice(0, 300))
          formData.append('liveOrganizerName', liveOrganizerName.trim())
          formData.append('liveStartsAt', liveStartsAt)
          formData.append('liveEndsAt', liveEndsAt)
          formData.append('liveTimezone', 'Africa/Lagos')
          formData.append('liveSessionVisibility', sessionVisibility)
          formData.append('liveDeliveryMode', liveDeliveryMode)
          if (liveDeliveryMode === 'TEAMS') {
            formData.append('liveTeamsJoinUrl', liveTeamsJoinUrl.trim())
          } else if (liveDeliveryMode === 'STREAM') {
            formData.append('liveStreamUrl', liveStreamUrl.trim())
          }
          if (liveAttendanceCode.trim()) formData.append('liveAttendanceCode', liveAttendanceCode.trim().toUpperCase())
          if (liveMaxParticipants.trim()) formData.append('liveMaxParticipants', liveMaxParticipants.trim())
          if (selectedStaffIds.length > 0) formData.append('liveInvitedUserIds', selectedStaffIds.join(','))
          if (liveManualEmails.trim()) formData.append('liveManualInviteEmails', liveManualEmails.trim())
        } else {
          // Standard course: custom module structure
          moduleTitles.forEach((mTitle, idx) => {
            formData.append(`moduleTitle_${idx}`, mTitle)
          })

          formData.append('initialLessonTitle', initialLessonTitle)
          formData.append('initialLessonType', initialLessonType)
          formData.append('initialDurationMinutes', initialDurationMinutes)

          if (initialLessonType === 'READING') {
            formData.append('initialLessonBody', initialLessonBody)
          } else if (initialLessonType === 'SLIDE_DECK') {
            formData.append('initialSlideDeckUrl', initialStreamEmbedUrl)
            formData.append('initialLessonBody', initialLessonBody)
          } else if (initialLessonType === 'VIDEO') {
            formData.append('initialStreamEmbedUrl', initialStreamEmbedUrl)
          } else if (initialLessonType === 'DOCUMENT') {
            formData.append('initialResourceUrl', initialStreamEmbedUrl)
          }
        }

        const res = await createCourseAction(formData)
        if (res?.success && res?.redirectUrl) {
          router.push(res.redirectUrl)
        } else if (res?.error) {
          setErrorMsg(res.error)
          alert(res.error)
        }
      } catch (err: any) {
        if (err?.message === 'NEXT_REDIRECT') return
        const errorText = err?.message || 'Failed to create course. Please verify if the Course Code is unique.'
        if (errorText.includes('Server Action') || errorText.includes('was not found')) {
          alert('A new platform deployment was just completed. The page will reload now to connect to the latest version.')
          window.location.reload()
          return
        }
        setErrorMsg(errorText)
        alert(errorText)
        console.error(err)
      }
    })
  }

  const advanceLiveStep = () => {
    setErrorMsg(null)
    if (liveStep === 0 && (!code.trim() || !title.trim() || !description.trim())) {
      setErrorMsg('Enter the course code, title, and summary before continuing.')
      return
    }
    if (liveStep === 1) {
      if (!liveStartsAt || !liveEndsAt) {
        setErrorMsg('Choose a start time and expected end time.')
        return
      }
      if (new Date(liveEndsAt) <= new Date(liveStartsAt)) {
        setErrorMsg('The expected end time must be after the start time.')
        return
      }
      if (liveDeliveryMode === 'TEAMS' && !liveTeamsJoinUrl.trim()) {
        setErrorMsg('Add the Microsoft Teams meeting URL to continue.')
        return
      }
      if (liveDeliveryMode === 'STREAM' && !liveStreamUrl.trim()) {
        setErrorMsg('Add the live stream URL to continue.')
        return
      }
    }
    setLiveStep((step) => Math.min(step + 1, 2))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <form onSubmit={handleSubmit} className="premium-glass-form" noValidate>
      {/* Success Message */}
      {successMsg && (
        <div role="alert" aria-live="polite" className="alert-success" style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          borderRadius: '8px',
          background: 'rgba(5,150,105,0.08)',
          border: '1px solid rgba(5,150,105,0.2)',
          color: '#059669',
          fontSize: '0.9rem',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          {successMsg}
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div role="alert" aria-live="assertive" className="alert-error" style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          borderRadius: '8px',
          background: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)',
          color: '#dc2626',
          fontSize: '0.9rem',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <polyline points="12 16 12.01 16"></polyline>
          </svg>
          {errorMsg}
        </div>
      )}

      {/* ── PRIMARY FIRST DECISION: COURSE DELIVERY TYPE ── */}
      <div style={{
        marginBottom: '2.5rem',
        padding: '1.75rem',
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        border: '1.5px solid #cbd5e1',
        boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
      }}>
        <div style={{ marginBottom: '1.25rem' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0f5132', backgroundColor: '#ecfdf5', padding: '0.25rem 0.65rem', borderRadius: '4px' }}>
            Primary Course Format
          </span>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0.45rem 0 0.25rem', letterSpacing: '-0.01em' }}>
            What type of course would you like to create?
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
            Selecting your course format will configure the tailored setup form below.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
          {/* Standard Course Card */}
          <div
            onClick={() => setCourseFormat('STANDARD')}
            style={{
              padding: '1.35rem',
              borderRadius: '12px',
              border: `2px solid ${courseFormat === 'STANDARD' ? '#0f5132' : '#e2e8f0'}`,
              backgroundColor: courseFormat === 'STANDARD' ? '#f0fdf4' : '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.9rem',
              boxShadow: courseFormat === 'STANDARD' ? '0 6px 20px rgba(15,81,50,0.1)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <input
              type="radio"
              name="courseFormatSelector"
              value="STANDARD"
              checked={courseFormat === 'STANDARD'}
              onChange={() => setCourseFormat('STANDARD')}
              style={{ marginTop: '4px', cursor: 'pointer', width: '18px', height: '18px', accentColor: '#0f5132' }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f5132', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                Standard Course (Self-Paced)
              </div>
              <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0.35rem 0 0', lineHeight: 1.45 }}>
                Multi-module curriculum with readings, PowerPoint slide decks, pre-recorded video lectures, and in-training diagnostic quizzes.
              </p>
            </div>
          </div>

          {/* Live Interactive Course Card */}
          <div
            onClick={() => {
              setCourseFormat('LIVE')
              if (!initialLessonTitle || initialLessonTitle === 'Introduction & Learning Objectives') {
                setInitialLessonTitle('Live Masterclass Overview & Study Guide')
              }
            }}
            style={{
              padding: '1.35rem',
              borderRadius: '12px',
              border: `2px solid ${courseFormat === 'LIVE' ? '#0f5132' : '#e2e8f0'}`,
              backgroundColor: courseFormat === 'LIVE' ? '#f0fdf4' : '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.9rem',
              boxShadow: courseFormat === 'LIVE' ? '0 6px 20px rgba(15,81,50,0.1)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <input
              type="radio"
              name="courseFormatSelector"
              value="LIVE"
              checked={courseFormat === 'LIVE'}
              onChange={() => {
                setCourseFormat('LIVE')
                if (!initialLessonTitle || initialLessonTitle === 'Introduction & Learning Objectives') {
                  setInitialLessonTitle('Live Masterclass Overview & Study Guide')
                }
              }}
              style={{ marginTop: '4px', cursor: 'pointer', width: '18px', height: '18px', accentColor: '#0f5132' }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f5132', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                Live Interactive Course (Live Training Session)
              </div>
              <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0.35rem 0 0', lineHeight: 1.45 }}>
                Schedule a course session with a defined delivery provider, access policy, roster, attendance record, and replay workflow.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════════════ */}
      {/* ── BRANCH A: DEDICATED LIVE INTERACTIVE COURSE FORM ──────────────────────── */}
      {/* ════════════════════════════════════════════════════════════════════════════ */}
      {courseFormat === 'LIVE' ? (
        <div className="live-course-wizard">
          <div className="live-course-wizard-head">
            <div className="live-course-wizard-heading">
              <span>LIVE COURSE SETUP · STEP {liveStep + 1} OF 3</span>
              <h3>{['Course details', 'Schedule and platform', 'Audience and review'][liveStep]}</h3>
              <p>{['Start with the information learners need to identify this course.', 'Set when the session runs and which meeting service it uses.', 'Choose who can access it, then review the setup before creating the draft.'][liveStep]}</p>
            </div>
            <div className="live-course-wizard-steps" aria-label="Live course setup progress">
              {['Details', 'Schedule', 'Audience'].map((label, index) => (
                <button
                  key={label}
                  type="button"
                  className={index === liveStep ? 'is-current' : index < liveStep ? 'is-complete' : ''}
                  onClick={() => index < liveStep && setLiveStep(index)}
                  disabled={index >= liveStep}
                  aria-current={index === liveStep ? 'step' : undefined}
                >
                  <span>{index < liveStep ? '✓' : index + 1}</span>{label}
                </button>
              ))}
            </div>
          </div>
          {/* Section 1: Course & Session Identity */}
          {liveStep === 0 && <div className="live-course-wizard-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Live Course Identity
                </h3>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  Basic course identification details for the QMS Academy directory.
                </p>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="premium-input-wrap">
                <label htmlFor="live-course-code">Course Code *</label>
                <input
                  id="live-course-code"
                  name="code"
                  required
                  placeholder="e.g. QMS-AWT-026-00"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  style={{ textTransform: 'uppercase', fontWeight: 700 }}
                />
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-category">Category</label>
                <input
                  id="live-category"
                  name="category"
                  placeholder="Quality Management"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
            </div>

            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="live-title">Course &amp; Session Title *</label>
              <input
                id="live-title"
                name="title"
                required
                placeholder="e.g. Interactive Workshop: RAC SOP Compliance Review"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ fontWeight: 600 }}
              />
            </div>

            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="live-description">Course Summary &amp; Objectives *</label>
              <textarea
                id="live-description"
                name="description"
                required
                rows={3}
                placeholder="Brief summary of session objectives, topics to be covered, and preparation required..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="live-objectives">Key Learning Outcomes (Optional - One per line)</label>
              <textarea
                id="live-objectives"
                name="objectives"
                rows={2}
                placeholder="e.g. Master RAC SOP compliance workflows&#10;Interactive live review of audit findings&#10;Real-time Q&A with Lead Inspectors"
                value={objectivesText}
                onChange={(e) => setObjectivesText(e.target.value)}
              />
            </div>
          </div>}

          {/* Section 2: Virtual Classroom & Scheduling Setup */}
          {liveStep > 0 && <div className="live-course-wizard-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', paddingBottom: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
              
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {liveStep === 1 ? 'Schedule and platform' : 'Audience and access'}
                </h3>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  {liveStep === 1 ? 'Set the session time, organizer, and delivery platform.' : 'Choose who can access the course and manage invitations.'}
                </p>
              </div>
            </div>

            {/* Visibility Selector */}
            {liveStep === 2 && <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                Session Visibility *
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
                <label style={{
                  padding: '0.9rem 1.1rem',
                  borderRadius: '8px',
                    border: `1.5px solid ${sessionVisibility === 'PUBLIC' ? '#0f5132' : '#cbd5e1'}`,
                    backgroundColor: sessionVisibility === 'PUBLIC' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="liveVisibilityRadio"
                    value="PUBLIC"
                    checked={sessionVisibility === 'PUBLIC'}
                    onChange={() => setSessionVisibility('PUBLIC')}
                    style={{ accentColor: '#0f5132' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#065f46' }}>Public (All Staff &amp; Learners)</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Open to everyone. Announcement emails sent to all officers.</div>
                  </div>
                </label>

                <label style={{
                  padding: '0.9rem 1.1rem',
                  borderRadius: '8px',
                    border: `1.5px solid ${sessionVisibility === 'PRIVATE' ? '#dc2626' : '#cbd5e1'}`,
                    backgroundColor: sessionVisibility === 'PRIVATE' ? '#fef2f2' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}>
                  <input
                    type="radio"
                    name="liveVisibilityRadio"
                    value="PRIVATE"
                    checked={sessionVisibility === 'PRIVATE'}
                    onChange={() => setSessionVisibility('PRIVATE')}
                    style={{ accentColor: '#dc2626' }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#991b1b' }}>Private (Invite-Only with Passcode)</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Restricted to selected staff with personal invitation passcodes.</div>
                  </div>
                </label>
              </div>
            </div>}

            {/* Timings & Facilitator */}
            {liveStep === 1 && <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
              <div className="premium-input-wrap">
                <label htmlFor="live-starts">Date &amp; Start Time *</label>
                <input
                  id="live-starts"
                  type="datetime-local"
                  required
                  value={liveStartsAt}
                  onChange={(e) => setLiveStartsAt(e.target.value)}
                  style={{ fontWeight: 700 }}
                />
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-ends">Expected End Time *</label>
                <input
                  id="live-ends"
                  type="datetime-local"
                  required
                  value={liveEndsAt}
                  onChange={(e) => setLiveEndsAt(e.target.value)}
                />
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-trainer-name">Trainer / Organizer Name</label>
                <input
                  id="live-trainer-name"
                  placeholder="e.g. Dr. A. O. Bello (QMS Lead)"
                  value={liveOrganizerName}
                  onChange={(e) => setLiveOrganizerName(e.target.value)}
                />
              </div>

              <div className="premium-input-wrap">
                <label htmlFor="live-seat-limit">Participant Seat Limit (optional)</label>
                <input
                  id="live-seat-limit"
                  type="number"
                  min="1"
                  placeholder="e.g. 50 or 100 (Leave blank for unlimited)"
                  value={liveMaxParticipants}
                  onChange={(e) => setLiveMaxParticipants(e.target.value)}
                />
              </div>
            </div>

            {/* Delivery Platform */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                Delivery Platform
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <label style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveDeliveryMode === 'WEBRTC' ? '#0f5132' : '#cbd5e1'}`,
                  backgroundColor: liveDeliveryMode === 'WEBRTC' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: liveDeliveryMode === 'WEBRTC' ? '#0f5132' : '#334155',
                }}>
                  <input
                    type="radio"
                    name="deliveryModeSelector"
                    value="WEBRTC"
                    checked={liveDeliveryMode === 'WEBRTC'}
                    onChange={() => setLiveDeliveryMode('WEBRTC')}
                    style={{ accentColor: '#0f5132' }}
                  />
                  Jitsi Meet
                </label>

                <label style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveDeliveryMode === 'TEAMS' ? '#0f5132' : '#cbd5e1'}`,
                  backgroundColor: liveDeliveryMode === 'TEAMS' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: liveDeliveryMode === 'TEAMS' ? '#0f5132' : '#334155',
                }}>
                  <input
                    type="radio"
                    name="deliveryModeSelector"
                    value="TEAMS"
                    checked={liveDeliveryMode === 'TEAMS'}
                    onChange={() => setLiveDeliveryMode('TEAMS')}
                    style={{ accentColor: '#0f5132' }}
                  />
                  Microsoft Teams
                </label>

                <label style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${liveDeliveryMode === 'STREAM' ? '#0f5132' : '#cbd5e1'}`,
                  backgroundColor: liveDeliveryMode === 'STREAM' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: liveDeliveryMode === 'STREAM' ? '#0f5132' : '#334155',
                }}>
                  <input
                    type="radio"
                    name="deliveryModeSelector"
                    value="STREAM"
                    checked={liveDeliveryMode === 'STREAM'}
                    onChange={() => setLiveDeliveryMode('STREAM')}
                    style={{ accentColor: '#0f5132' }}
                  />
                  Live Stream Broadcast
                </label>
              </div>

              {liveDeliveryMode === 'WEBRTC' && (
                <div style={{ marginTop: '0.75rem', padding: '0.65rem 0.85rem', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0', fontSize: '0.82rem', color: '#065f46' }}>
                  Hosted meet.jit.si rooms use the public service and do not accept Academy JWTs. Use Jitsi for public sessions only; use Teams for restricted sessions. The first person to open a room may need to authenticate with Jitsi.
                </div>
              )}

              {liveDeliveryMode === 'TEAMS' && (
                <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                  <label htmlFor="teams-url">Microsoft Teams Meeting URL *</label>
                  <input
                    id="teams-url"
                    placeholder="https://teams.microsoft.com/l/meetup-join/..."
                    value={liveTeamsJoinUrl}
                    onChange={(e) => setLiveTeamsJoinUrl(e.target.value)}
                  />
                </div>
              )}

              {liveDeliveryMode === 'STREAM' && (
                <div className="premium-input-wrap" style={{ marginTop: '0.75rem' }}>
                  <label htmlFor="stream-url">Live Stream URL (YouTube / Vimeo / Stream) *</label>
                  <input
                    id="stream-url"
                    placeholder="e.g. https://www.youtube.com/watch?v=... or Vimeo live stream URL"
                    value={liveStreamUrl}
                    onChange={(e) => setLiveStreamUrl(e.target.value)}
                  />
                </div>
              )}
            </div>
            </>}

            {/* Attendance Code */}
            {liveStep === 2 && <div className="premium-input-wrap" style={{ marginBottom: '1.25rem' }}>
              <label htmlFor="live-attendance">Attendance Verification Code (Optional)</label>
              <input
                id="live-attendance"
                placeholder="Leave blank to auto-generate (e.g. NAF-LIVE-XXXXXX)"
                value={liveAttendanceCode}
                onChange={(e) => setLiveAttendanceCode(e.target.value.toUpperCase())}
                style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
              />
              <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
                Shared verbally by the instructor during the webinar to record confirmed participant presence in ISO audit records.
              </span>
            </div>}

            {/* Private Course Invitee Directory Picker */}
            {liveStep === 2 && sessionVisibility === 'PUBLIC' && (
              <div className="live-course-audience-note">
                This course will be visible to all staff. A Jitsi room link can be shared outside the Academy, so use Teams for restricted training.
              </div>
            )}
            {liveStep === 2 && sessionVisibility === 'PRIVATE' && (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    Targeted Staff Invitees ({selectedStaffIds.length} Selected)
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={handleSelectAllFilteredStaff}
                      style={{ fontSize: '0.75rem', background: 'none', border: 'none', color: '#0f5132', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Select All Filtered
                    </button>
                    <span style={{ color: '#cbd5e1' }}>|</span>
                    <button
                      type="button"
                      onClick={handleDeselectAllStaff}
                      style={{ fontSize: '0.75rem', background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Search staff by name, email, or department..."
                  value={staffSearchQuery}
                  onChange={(e) => setStaffSearchQuery(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', marginBottom: '0.75rem' }}
                />

                <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#ffffff', padding: '0.5rem' }}>
                  {filteredStaff.length === 0 ? (
                    <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                      No staff members match &quot;{staffSearchQuery}&quot;
                    </div>
                  ) : (
                    filteredStaff.map((staff) => {
                      const isSelected = selectedStaffIds.includes(staff.id)
                      return (
                        <div
                          key={staff.id}
                          onClick={() => handleToggleStaff(staff.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.45rem 0.6rem',
                            borderRadius: '6px',
                            backgroundColor: isSelected ? '#f0fdf4' : 'transparent',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            style={{ cursor: 'pointer', accentColor: '#0f5132' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }}>
                              {staff.name}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              {staff.email} {staff.department && `• ${staff.department}`}
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Manual Email Invites */}
                <div className="premium-input-wrap" style={{ marginTop: '1rem' }}>
                  <label htmlFor="manual-emails">
                    Invite Unregistered / External Attendees via Email
                  </label>
                  <textarea
                    id="manual-emails"
                    rows={2}
                    placeholder="officer1@nafdac.gov.ng, officer2@nafdac.gov.ng..."
                    value={liveManualEmails}
                    onChange={(e) => setLiveManualEmails(e.target.value)}
                  />
                  <small style={{ color: '#64748b', fontSize: '0.75rem' }}>
                    Separate multiple emails with commas. Unregistered staff will receive an onboarding invite email with a single-click registration link and invite code.
                  </small>
                </div>
              </div>
            )}
            {liveStep === 2 && <div className="live-course-review" aria-label="Course setup review">
              <strong>Review</strong>
              <span>{code || 'Course code'} · {title || 'Course title'}</span>
              <span>{liveStartsAt ? new Date(liveStartsAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'Session time'} · {liveDeliveryMode === 'WEBRTC' ? 'Jitsi Meet' : liveDeliveryMode === 'TEAMS' ? 'Microsoft Teams' : 'Live stream'}</span>
              <span>{sessionVisibility === 'PUBLIC' ? 'Open session' : `${selectedStaffIds.length} invited staff`} · {liveAttendanceCode ? 'Custom attendance code' : 'Attendance code generated automatically'}</span>
            </div>}
            {liveStep === 2 && sessionVisibility === 'PRIVATE' && liveDeliveryMode === 'WEBRTC' && (
              <div className="live-course-audience-warning" role="alert">
                Private Jitsi access requires JWT authentication to be enabled on the configured Jitsi server. The server will confirm whether this session can be created.
              </div>
            )}
          </div>}

          {/* Submit Action for Live Course */}
          <div className="live-course-wizard-actions">
            <button
              type="button"
              onClick={() => window.history.back()}
              disabled={isPending}
              className="premium-btn-secondary"
              style={{ padding: '0.8rem 2rem', fontSize: '1rem' }}
            >
              Cancel
            </button>
            <div className="live-course-wizard-action-group">
              {liveStep > 0 && <button type="button" onClick={() => setLiveStep((step) => step - 1)} disabled={isPending} className="premium-btn-secondary">Back</button>}
              {liveStep < 2 ? (
                <button type="button" onClick={advanceLiveStep} disabled={isPending} className="premium-btn-primary">Continue</button>
              ) : (
                <button type="submit" disabled={isPending} className="premium-btn-primary">
                  {isPending ? 'Creating draft...' : 'Create course draft'}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ════════════════════════════════════════════════════════════════════════════ */
        /* ── BRANCH B: STANDARD MODULAR COURSE FORM ────────────────────────────────── */
        /* ════════════════════════════════════════════════════════════════════════════ */
        <div>
          {/* Step 1: Course Identity */}
          <div style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid #eaeaea' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: '#0f172a', fontWeight: 600 }}>
              Step 1: Course Identity
            </h3>
            <div className="form-grid-2">
              <div className="premium-input-wrap">
                <label htmlFor="course-code">Course Code *</label>
                <input 
                  id="course-code"
                  name="code" 
                  required 
                  aria-required="true"
                  aria-invalid={!!formErrors.code}
                  aria-describedby={formErrors.code ? 'code-error' : undefined}
                  placeholder="e.g. QMS-101" 
                  value={code} 
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  style={{ 
                    textTransform: 'uppercase',
                    borderColor: formErrors.code ? '#ef4444' : undefined,
                    backgroundColor: formErrors.code ? '#fef2f2' : undefined
                  }} 
                />
                {formErrors.code && (
                  <span id="code-error" role="alert" style={{
                    fontSize: '0.75rem',
                    color: '#ef4444',
                    marginTop: '0.25rem',
                    display: 'block'
                  }}>
                    {formErrors.code}
                  </span>
                )}
              </div>
              <div className="premium-input-wrap">
                <label htmlFor="course-category">Category</label>
                <input 
                  id="course-category"
                  name="category" 
                  placeholder="Quality Management" 
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                />
              </div>
            </div>
            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="course-title">Course Title *</label>
              <input 
                id="course-title"
                name="title" 
                required 
                aria-required="true"
                aria-invalid={!!formErrors.title}
                aria-describedby={formErrors.title ? 'title-error' : undefined}
                placeholder="Regulatory Affairs SOP Training" 
                value={title}
                onChange={e => setTitle(e.target.value)}
                style={{
                  borderColor: formErrors.title ? '#ef4444' : undefined,
                  backgroundColor: formErrors.title ? '#fef2f2' : undefined
                }} 
              />
              {formErrors.title && (
                <span id="title-error" role="alert" style={{
                  fontSize: '0.75rem',
                  color: '#ef4444',
                  marginTop: '0.25rem',
                  display: 'block'
                }}>
                  {formErrors.title}
                </span>
              )}
            </div>
            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="course-description">Description *</label>
              <textarea 
                id="course-description"
                name="description" 
                required 
                aria-required="true"
                aria-invalid={!!formErrors.description}
                aria-describedby={formErrors.description ? 'description-error' : undefined}
                rows={3} 
                placeholder="Explain the course objective and learning outcomes..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                style={{
                  borderColor: formErrors.description ? '#ef4444' : undefined,
                  backgroundColor: formErrors.description ? '#fef2f2' : undefined
                }} 
              />
              {formErrors.description && (
                <span id="description-error" role="alert" style={{
                  fontSize: '0.75rem',
                  color: '#ef4444',
                  marginTop: '0.25rem',
                  display: 'block'
                }}>
                  {formErrors.description}
                </span>
              )}
            </div>

            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="course-objectives">Learning Objectives (One per line)</label>
              <textarea 
                id="course-objectives"
                name="objectives" 
                rows={3} 
                placeholder="e.g. Understand NAFDAC QMS compliance protocols&#10;Master SOP guidelines for regulatory affairs&#10;Pass in-training phase gates and post-test assessment"
                value={objectivesText}
                onChange={e => setObjectivesText(e.target.value)}
              />
              <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>
                Enter key learning outcomes (one per line). These will be highlighted on the Course Landing &amp; Preview Page.
              </p>
            </div>

            {/* Course Visibility */}
            <div style={{ marginTop: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
                Course Visibility &amp; Trainee Access
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                <label style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${visibility === 'PUBLIC' ? '#059669' : '#cbd5e1'}`,
                  backgroundColor: visibility === 'PUBLIC' ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem'
                }}>
                  <input
                    type="radio"
                    name="courseVisibilityRadioStandard"
                    value="PUBLIC"
                    checked={visibility === 'PUBLIC'}
                    onChange={() => setVisibility('PUBLIC')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#065f46' }}>Public Course</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Open to all enrolled &amp; self-enrolling officers</div>
                  </div>
                </label>
                <label style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  border: `1.5px solid ${visibility === 'PRIVATE' ? '#dc2626' : '#cbd5e1'}`,
                  backgroundColor: visibility === 'PRIVATE' ? '#fef2f2' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem'
                }}>
                  <input
                    type="radio"
                    name="courseVisibilityRadioStandard"
                    value="PRIVATE"
                    checked={visibility === 'PRIVATE'}
                    onChange={() => setVisibility('PRIVATE')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#991b1b' }}>Private Course</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Restricted to assigned staff and invited trainees</div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Step 2: Course Structure & Modules */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', color: '#0f172a', fontWeight: 600, margin: 0 }}>
                Step 2: Course Structure &amp; Modules ({moduleTitles.length} Modules)
              </h3>
              <button 
                type="button"
                onClick={handleAddModule}
                className="premium-btn-secondary"
                style={{ fontSize: '0.85rem', padding: '0.35rem 0.85rem' }}
              >
                + Add Another Module
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
              Define the modules in this course. Each module can contain lessons, readings, and an In-Training Quiz (Phase Gate).
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              {moduleTitles.map((mTitle, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ flex: 1 }} className="premium-input-wrap">
                    <label htmlFor={`mod-title-${idx}`}>Module {idx + 1} Title *</label>
                    <input 
                      id={`mod-title-${idx}`}
                      name={`moduleTitle_${idx}`} 
                      required 
                      value={mTitle}
                      onChange={e => handleModuleTitleChange(idx, e.target.value)}
                    />
                  </div>
                  {moduleTitles.length > 1 && (
                    <button 
                      type="button"
                      onClick={() => handleRemoveModule(idx)}
                      style={{ marginTop: '1.5rem', background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.5rem' }}
                      title="Remove Module"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* First Lesson Initialization */}
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#0f172a', fontWeight: 600 }}>
              First Lesson Initialization
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
              Set up the very first lesson to kick off your course. You can add more in the Studio editor.
            </p>

            <div className="premium-input-wrap">
              <label htmlFor="lesson-title">Lesson Title *</label>
              <input 
                id="lesson-title"
                name="initialLessonTitle" 
                required 
                placeholder="Module 1 Overview & Objectives" 
                value={initialLessonTitle}
                onChange={e => setInitialLessonTitle(e.target.value)}
              />
            </div>

            <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
              <label htmlFor="lesson-type">Lesson Content Format</label>
              <select 
                id="lesson-type"
                name="initialLessonType" 
                value={initialLessonType} 
                onChange={e => setInitialLessonType(e.target.value)}
                style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', backgroundColor: '#fff' }}
              >
                <option value="READING">Reading Lesson (Markdown / Text)</option>
                <option value="SLIDE_DECK">Presentation (PDF / Slides)</option>
                <option value="VIDEO">Video Lecture (Upload Video)</option>
                <option value="DOCUMENT">Document Reference (Word / OneDrive / SharePoint)</option>
              </select>
            </div>

            {/* Video Lesson Type */}
            {initialLessonType === 'VIDEO' && (
              <div style={{ marginTop: '1.25rem', padding: '1.25rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <label style={{ display: 'block', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                  Upload Lesson Video
                </label>
                <input 
                  type="file" 
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleVideoFileUpload}
                  disabled={isVideoUploading}
                  style={{ display: 'block', width: '100%', padding: '0.5rem', border: '1px dashed #cbd5e1', borderRadius: '6px', background: '#fff' }}
                />
                {isVideoUploading && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <div style={{ fontSize: '0.8rem', color: '#059669', marginBottom: '0.25rem' }}>
                      Uploading video directly to Firebase Storage... {videoUploadProgress}%
                    </div>
                    <div style={{ width: '100%', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${videoUploadProgress}%`, height: '100%', background: '#059669', transition: 'width 0.3s' }} />
                    </div>
                  </div>
                )}
                {initialStreamEmbedUrl && (
                  <div style={{ marginTop: '0.75rem', padding: '0.5rem', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0', fontSize: '0.8rem', color: '#065f46' }}>
                    Video Ready: <code>{initialStreamEmbedUrl}</code>
                  </div>
                )}
              </div>
            )}

            {/* Slide Deck Type */}
            {initialLessonType === 'SLIDE_DECK' && (
              <div style={{ marginTop: '1.25rem', padding: '1.25rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <label style={{ display: 'block', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                  Upload Presentation (PowerPoint or PDF)
                </label>
                <input 
                  type="file" 
                  accept={ALLOWED_FILE_TYPES.join(',')}
                  onChange={handleFileChange}
                  style={{ display: 'block', width: '100%', padding: '0.5rem', border: '1px dashed #cbd5e1', borderRadius: '6px', background: '#fff' }}
                />
                {presentationFile && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#059669' }}>
                    Selected: {presentationFile.name} ({(presentationFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </div>
                )}
              </div>
            )}

            {/* Reading Type */}
            {initialLessonType === 'READING' && (
              <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
                <label htmlFor="lesson-body">Lesson Content (Markdown Supported)</label>
                <textarea 
                  id="lesson-body"
                  name="initialLessonBody" 
                  rows={5} 
                  placeholder="Enter lesson notes, guidelines, and reading materials..."
                  value={initialLessonBody}
                  onChange={e => setInitialLessonBody(e.target.value)}
                />
              </div>
            )}

            {/* Document Reference Type */}
            {initialLessonType === 'DOCUMENT' && (
              <div className="premium-input-wrap" style={{ marginTop: '1.25rem' }}>
                <label htmlFor="resource-url">Document Reference URL *</label>
                <input 
                  id="resource-url"
                  name="initialStreamEmbedUrl" 
                  type="text"
                  required
                  placeholder="https://sharepoint.microsoft.com/document/..."
                  value={initialStreamEmbedUrl}
                  onChange={e => setInitialStreamEmbedUrl(e.target.value)}
                />
              </div>
            )}

            <div className="form-grid-2" style={{ marginTop: '1.25rem' }}>
              <div className="premium-input-wrap">
                <label htmlFor="duration">Estimated Duration (Minutes)</label>
                <input 
                  id="duration"
                  name="initialDurationMinutes" 
                  type="number" 
                  min="1"
                  max="480"
                  placeholder="15" 
                  value={initialDurationMinutes}
                  onChange={e => setInitialDurationMinutes(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Submit Action for Standard Course */}
          <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem', alignItems: 'center' }}>
            <button 
              type="button"
              onClick={() => window.history.back()}
              disabled={isPending || isUploading || isParsing}
              className="premium-btn-secondary"
              style={{ padding: '0.8rem 2rem', fontSize: '1rem' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isPending || isUploading || isParsing}
              className="premium-btn-primary" 
              style={{ 
                padding: '0.8rem 2.5rem', 
                fontSize: '1.05rem', 
                justifyContent: 'center',
                opacity: (isPending || isUploading || isParsing) ? 0.7 : 1,
                cursor: (isPending || isUploading || isParsing) ? 'not-allowed' : 'pointer'
              }}
            >
              {isPending ? 'Creating Course Draft...' : 'Create Course Draft'}
            </button>
          </div>
        </div>
      )}
    </form>
  )
}
