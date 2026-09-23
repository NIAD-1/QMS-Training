import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/modules/auth/authorization'
import { getAllTrainingSessions, getTrainingSessionsForUser } from '@/modules/live-training/repository'
import { getAllCourses } from '@/modules/courses/repository'
import { createTrainingSessionAction } from '@/modules/live-training/actions'

export default async function LiveTrainingPage() {
  const user = await requireUser()
  const isAdminOrSupervisor = user.role === 'ADMIN' || user.role === 'SUPERVISOR'
  const [sessions, courses, allStaff] = await Promise.all([
    isAdminOrSupervisor ? getAllTrainingSessions() : getTrainingSessionsForUser(user.id),
    isAdminOrSupervisor ? getAllCourses() : Promise.resolve([]),
    isAdminOrSupervisor
      ? prisma.user.findMany({
          where: { status: 'ACTIVE' },
          select: { id: true, name: true, email: true, department: true },
          orderBy: { name: 'asc' },
          take: 50,
        })
      : Promise.resolve([]),
  ])

  const upcomingSessions = sessions.filter((s) => s.status === 'SCHEDULED')
  const pastSessions = sessions.filter((s) => s.status === 'COMPLETED')

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '2rem 1.5rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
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
              Interactive Live Learning &amp; Webinars
            </p>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0.5rem', letterSpacing: '-0.02em' }}>
              🎙️ NAFDAC Virtual Classroom &amp; Live Training
            </h1>
            <p style={{ color: '#475569', fontSize: '0.95rem', margin: 0, maxWidth: '750px', lineHeight: 1.6 }}>
              Join scheduled live webinars, interactive Q&amp;A sessions, and workshops conducted by NAFDAC Quality Management System officers. Built directly into your browser with zero extra downloads.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#eff6ff', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
            <span style={{ fontSize: '1.2rem' }}>🎓</span>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>Delivery Platform</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1e3a8a' }}>NAFDAC Classroom (WebRTC)</div>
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
              There are currently no active training webinars scheduled. New interactive sessions will appear here once published by the Quality Management Directorate.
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
              const isPrivate = session.visibility === 'PRIVATE'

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
                  <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '6px', backgroundColor: isPrivate ? '#dc2626' : '#0f5132' }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <span style={{ backgroundColor: '#0f5132', color: '#ffffff', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        ● Virtual Classroom
                      </span>
                      <span style={{ backgroundColor: '#f1f5f9', color: '#334155', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                        {session.courseCode || 'QMS'}
                      </span>
                      {isPrivate && (
                        <span style={{ backgroundColor: '#fef2f2', color: '#991b1b', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                          🔒 Private Session
                        </span>
                      )}
                      <span style={{ backgroundColor: '#ecfdf5', color: '#065f46', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                        Scheduled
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

                  {/* Metadata Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #edf2f7' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Date &amp; Time</div>
                      <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>{dateStr} at {timeStr}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Trainer / Lead</div>
                      <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>{session.organizerName || 'QMS Lead Trainer'}</div>
                    </div>
                    {session.maxParticipants && (
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Participant Capacity</div>
                        <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: 700 }}>Limit: {session.maxParticipants} seats</div>
                      </div>
                    )}
                    {isAdminOrSupervisor && session.inviteCode && (
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#b91c1c', fontWeight: 700 }}>Admin Invite Code</div>
                        <div style={{ fontSize: '0.9rem', color: '#991b1b', fontWeight: 800, fontFamily: 'monospace' }}>{session.inviteCode}</div>
                      </div>
                    )}
                  </div>

                  {/* Action CTA */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
                    <Link
                      href={`/dashboard/live/${session.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.85rem 1.6rem',
                        borderRadius: '8px',
                        backgroundColor: '#0f5132',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        textDecoration: 'none',
                        boxShadow: '0 4px 12px rgba(15, 81, 50, 0.25)',
                      }}
                    >
                      🟢 Enter Live Classroom
                    </Link>

                    <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      Opens interactive video, live Q&amp;A chat, and attendance verification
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
              📅 Schedule Virtual Classroom Session
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.88rem', margin: 0 }}>
              Create an interactive live training session. Supports instant Jitsi Meet rooms, live stream broadcasting, and targeted private invitations.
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
                Associated Course *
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
                Session Visibility *
              </label>
              <select
                name="visibility"
                defaultValue="PUBLIC"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', backgroundColor: '#fff', fontWeight: 600 }}
              >
                <option value="PUBLIC">🌐 Public — All Enrolled Course Staff</option>
                <option value="PRIVATE">🔒 Private — Invite-Only with Secret Passcode</option>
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

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Participant Seat Limit (optional)
              </label>
              <input
                name="maxParticipants"
                type="number"
                min="1"
                placeholder="e.g. 50 or 100 (Leave blank for unlimited)"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Classroom Video URL (Optional)
              </label>
              <input
                name="joinUrl"
                type="url"
                placeholder="Leave blank to automatically generate a secure Jitsi Meet room (meet.jit.si)"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
              <span style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem', display: 'block' }}>
                💡 If left blank, a free encrypted room on <code>meet.jit.si</code> will be created automatically.
              </span>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                Live Stream Broadcast URL (Optional - For 300+ Viewers)
              </label>
              <input
                name="liveStreamUrl"
                type="url"
                placeholder="e.g. https://www.youtube.com/watch?v=... or Vimeo live stream URL"
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              />
              <span style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem', display: 'block' }}>
                💡 For massive nationwide broadcasts (300+ people), paste an unlisted YouTube or Vimeo live stream to guarantee zero lag.
              </span>
            </div>

            {/* Targeted User Invitee Selector for Private Sessions */}
            {allStaff.length > 0 && (
              <div style={{ gridColumn: '1 / -1', background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                  Targeted Staff Invitees (For Private Sessions)
                </label>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 0.5rem 0' }}>
                  Select staff members who should receive private invite codes and targeted email notifications:
                </p>
                <div style={{ maxHeight: '140px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.5rem', background: '#fff', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.35rem' }}>
                  {allStaff.map((staff) => (
                    <label key={staff.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#334155', cursor: 'pointer' }}>
                      <input type="checkbox" name="invitedUserIds" value={staff.id} />
                      <span>{staff.name} {staff.department ? `(${staff.department})` : ''}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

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
                Schedule &amp; Publish Classroom Session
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
              <div key={session.id} style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>{session.title}</h4>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>Conducted by {session.organizerName || 'Trainer'}</p>
                </div>
                <Link
                  href={`/dashboard/live/${session.id}`}
                  style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f5132', textDecoration: 'none', background: '#ecfdf5', padding: '0.45rem 0.9rem', borderRadius: '6px', border: '1px solid #a7f3d0' }}
                >
                  Watch Replay &amp; View Discussion 📺
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
