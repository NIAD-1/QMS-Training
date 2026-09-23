import Link from 'next/link'
import { requireUser } from '@/modules/auth/authorization'
import { getAllTrainingSessions, getTrainingSessionsForUser } from '@/modules/live-training/repository'
import { getAllCourses } from '@/modules/courses/repository'
import { createTrainingSessionAction } from '@/modules/live-training/actions'

export default async function LiveTrainingPage() {
  const user = await requireUser()
  const isAdminOrSupervisor = user.role === 'ADMIN' || user.role === 'SUPERVISOR'
  const [sessions, courses] = await Promise.all([
    isAdminOrSupervisor ? getAllTrainingSessions() : getTrainingSessionsForUser(user.id),
    isAdminOrSupervisor ? getAllCourses() : Promise.resolve([]),
  ])

  const upcomingSessions = sessions.filter((s) => s.status === 'SCHEDULED')
  const pastSessions = sessions.filter((s) => s.status === 'COMPLETED')

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Top Breadcrumb Header */}
      <header style={{ marginBottom: '2rem' }}>
        <Link
          href="/dashboard"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#0f5132', textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem', marginBottom: '1rem' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Home
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p style={{ margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.75rem', fontWeight: 800, color: '#0f5132' }}>
              Interactive Live Learning
            </p>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0.5rem', letterSpacing: '-0.02em' }}>
              🎙️ Microsoft Teams Live Training
            </h1>
            <p style={{ color: '#475569', fontSize: '0.95rem', margin: 0, maxWidth: '700px', lineHeight: 1.6 }}>
              Join scheduled Microsoft Teams live webinars, interactive Q&amp;A sessions, and workshops conducted by NAFDAC Quality Management System officers.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#eff6ff', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
            <span style={{ fontSize: '1.2rem' }}>💼</span>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>Official Platform</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e3a8a' }}>Microsoft Teams</div>
            </div>
          </div>
        </div>
      </header>

      {/* Upcoming Sessions List */}
      <section style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          📅 Upcoming Live Sessions ({upcomingSessions.length})
        </h2>

        {upcomingSessions.length === 0 ? (
          <div style={{
            padding: '3.5rem 2rem',
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px dashed #cbd5e1',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.75rem',
          }}>
            <div style={{ fontSize: '2.8rem' }}>📅</div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
              No Live Sessions Currently Scheduled
            </h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.92rem', maxWidth: '480px', lineHeight: 1.6 }}>
              There are currently no active Microsoft Teams training webinars scheduled. New interactive sessions will appear here once published by the Quality Management Directorate.
            </p>
            {isAdminOrSupervisor && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.88rem', color: '#0f5132', fontWeight: 700 }}>
                👇 As an Administrator, you can schedule and publish a new session below.
              </p>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {upcomingSessions.map((session) => {
              const startDate = new Date(session.startsAt)
              const dateStr = startDate.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
              const timeStr = startDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

              return (
                <article
                  key={session.id}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.04)',
                    padding: '1.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Left accent bar */}
                  <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '6px', backgroundColor: '#505ac9' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <span style={{ backgroundColor: '#505ac9', color: '#ffffff', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19.5 4h-15A2.5 2.5 0 002 6.5v11A2.5 2.5 0 004.5 20h15a2.5 2.5 0 002.5-2.5v-11A2.5 2.5 0 0019.5 4zm-9 11.5l-5-3.5 5-3.5v7zm9 0l-5-3.5 5-3.5v7z"/></svg>
                        Microsoft Teams Live
                      </span>
                      <span style={{ backgroundColor: '#f1f5f9', color: '#334155', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                        {session.courseCode || 'QMS'}
                      </span>
                      <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                        ● Scheduled
                      </span>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                      WAT (West Africa Time)
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem', lineHeight: 1.3 }}>
                      {session.title}
                    </h3>
                    {session.summary && (
                      <p style={{ color: '#475569', fontSize: '0.92rem', margin: 0, lineHeight: 1.6 }}>
                        {session.summary}
                      </p>
                    )}
                  </div>

                  {/* Metadata Pills */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #edf2f7' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Date &amp; Time</div>
                      <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>{dateStr} at {timeStr}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Trainer / Lead</div>
                      <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>{session.organizerName || 'QMS Lead Trainer'}</div>
                    </div>
                    {session.attendanceCode && (
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Attendance Code</div>
                        <div style={{ fontSize: '0.9rem', color: '#059669', fontWeight: 800, fontFamily: 'monospace' }}>{session.attendanceCode}</div>
                      </div>
                    )}
                    {session.teamsMeetingId && (
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Teams Meeting ID</div>
                        <div style={{ fontSize: '0.9rem', color: '#1e3a8a', fontWeight: 700, fontFamily: 'monospace' }}>{session.teamsMeetingId}</div>
                      </div>
                    )}
                  </div>

                  {/* Action CTA */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
                    <a
                      href={session.teamsJoinUrl || 'https://teams.microsoft.com'}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.85rem 1.6rem',
                        borderRadius: '8px',
                        backgroundColor: '#505ac9',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        textDecoration: 'none',
                        boxShadow: '0 4px 12px rgba(80, 90, 201, 0.25)',
                        transition: 'background-color 0.2s',
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.5 4h-15A2.5 2.5 0 002 6.5v11A2.5 2.5 0 004.5 20h15a2.5 2.5 0 002.5-2.5v-11A2.5 2.5 0 0019.5 4zm-9 11.5l-5-3.5 5-3.5v7zm9 0l-5-3.5 5-3.5v7z"/></svg>
                      Join Microsoft Teams Meeting
                    </a>

                    <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      Opens in Microsoft Teams desktop app or web browser
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Admin / Supervisor Section: Schedule New Session */}
      {isAdminOrSupervisor && (
        <section style={{ backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #cbd5e1', padding: '2rem', marginBottom: '3rem', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <span style={{ backgroundColor: '#f1f5f9', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
              ADMINISTRATOR &amp; SUPERVISOR TOOL
            </span>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.4rem 0 0.2rem' }}>
              📅 Schedule New Microsoft Teams Training Session
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.88rem', margin: 0 }}>
              Create a live training session for staff. Details and calendar invites will be available immediately.
            </p>
          </div>

          <form
            action={async (formData: FormData) => {
              'use server'
              const courseId = (formData.get('courseId') as string) || courses[0]?.id
              if (courseId) {
                await createTrainingSessionAction(courseId, formData)
              }
            }}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}
          >
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Session Title *
              </label>
              <input
                name="title"
                required
                placeholder="e.g. Interactive Workshop: RAC SOP Compliance Review"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Associated Course
              </label>
              <select
                name="courseId"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', backgroundColor: '#fff' }}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Trainer / Organizer Name
              </label>
              <input
                name="organizerName"
                placeholder="e.g. Dr. A. O. Bello (QMS Lead)"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Date &amp; Start Time *
              </label>
              <input
                name="startsAt"
                type="datetime-local"
                required
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                End Time (optional)
              </label>
              <input
                name="endsAt"
                type="datetime-local"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Microsoft Teams Meeting Join URL *
              </label>
              <input
                name="teamsJoinUrl"
                type="url"
                required
                placeholder="https://teams.microsoft.com/l/meetup-join/..."
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Teams Meeting ID (optional)
              </label>
              <input
                name="teamsMeetingId"
                placeholder="e.g. 982 431 829 104"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Attendance Code (optional)
              </label>
              <input
                name="attendanceCode"
                placeholder="e.g. NAF-QMS-01"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Summary / Objectives
              </label>
              <textarea
                name="summary"
                rows={3}
                placeholder="Brief summary of session objectives and preparation..."
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1', marginTop: '0.5rem' }}>
              <button
                type="submit"
                style={{
                  padding: '0.85rem 1.75rem',
                  borderRadius: '8px',
                  backgroundColor: '#0f5132',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                Schedule &amp; Publish Teams Session
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Past Sessions Archive */}
      {pastSessions.length > 0 && (
        <section>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#64748b', marginBottom: '1rem' }}>
            📁 Past Sessions &amp; Recordings ({pastSessions.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {pastSessions.map((session) => (
              <div key={session.id} style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>{session.title}</h4>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>Conducted by {session.organizerName || 'Trainer'}</p>
                </div>
                {session.recordingUrl && (
                  <a href={session.recordingUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f5132', textDecoration: 'none' }}>
                    Watch Recording 📺
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
