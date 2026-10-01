import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/modules/auth/authorization'
import { getAllScheduledTrainingSessionsWithAccess } from '@/modules/live-training/repository'
import { getAllCourses } from '@/modules/courses/repository'
import { createTrainingSessionAction } from '@/modules/live-training/actions'
import { ScheduledLiveCard } from '@/components/scheduled-live-card'

export default async function LiveTrainingPage() {
  const user = await requireUser()
  const isAdminOrSupervisor = user.role === 'ADMIN' || user.role === 'SUPERVISOR'
  const [sessions, courses, allStaff] = await Promise.all([
    getAllScheduledTrainingSessionsWithAccess(user.id),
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

      {/* Admin Quick Jump to Course Studio */}
      {isAdminOrSupervisor && (
        <section style={{ backgroundColor: '#f0fdf4', borderRadius: '12px', border: '1.5px solid #bbf7d0', padding: '1.25rem 1.5rem', marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.5rem' }}>⚙️</span>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#065f46' }}>
                Course Studio Live Class Integration Active
              </h4>
              <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.82rem', color: '#047857' }}>
                You can schedule and manage live classes directly inside the Course Studio for each individual course.
              </p>
            </div>
          </div>
          <Link
            href="/admin/courses"
            style={{
              backgroundColor: '#0f5132',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.85rem',
              padding: '0.55rem 1.1rem',
              borderRadius: '6px',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            Manage Courses in Studio ↗
          </Link>
        </section>
      )}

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
                👇 As an Administrator, you can schedule and publish a new session below or inside Course Studio.
              </p>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {upcomingSessions.map((session) => (
              <ScheduledLiveCard
                key={session.id}
                session={session}
                isAdminOrSupervisor={isAdminOrSupervisor}
              />
            ))}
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
