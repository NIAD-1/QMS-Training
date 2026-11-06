import Link from 'next/link'
import { requireUser } from '@/modules/auth/authorization'
import { getAllScheduledTrainingSessionsWithAccess } from '@/modules/live-training/repository'
import { ScheduledLiveCard } from '@/components/scheduled-live-card'

export default async function LiveTrainingPage() {
  const user = await requireUser()
  const isAdminOrSupervisor = user.role === 'ADMIN' || user.role === 'SUPERVISOR'
  const sessions = await getAllScheduledTrainingSessionsWithAccess(user.id)

  const liveSessions = sessions.filter((s) => s.status === 'LIVE')
  const upcomingSessions = sessions.filter((s) => s.status === 'SCHEDULED')
  const pastSessions = sessions.filter((s) => s.status === 'COMPLETED' || s.status === 'CANCELLED')

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '2rem 1.5rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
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
              Live training
            </h1>
            <p style={{ color: '#475569', fontSize: '0.95rem', margin: 0, maxWidth: '750px', lineHeight: 1.6 }}>
              Instructor-led sessions, attendance evidence, and recordings for assigned NAFDAC training.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#f8fafc', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Session queue</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>{liveSessions.length} live · {upcomingSessions.length} scheduled</div>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Quick Jump to Course Studio */}
      {isAdminOrSupervisor && (
        <section style={{ backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', padding: '1.25rem 1.5rem', marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#065f46' }}>
              Course Studio Live Class Integration Active
            </h4>
            <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.82rem', color: '#047857' }}>
              You can schedule and manage live classes directly inside the Course Studio for each individual course.
            </p>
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
            Manage Courses in Studio
          </Link>
        </section>
      )}

      {/* Upcoming Sessions List */}
      {liveSessions.length > 0 && (
        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
            In progress ({liveSessions.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {liveSessions.map((session) => (
              <ScheduledLiveCard key={session.id} session={session} isAdminOrSupervisor={isAdminOrSupervisor} />
            ))}
          </div>
        </section>
      )}

      <section style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
          Upcoming Live Sessions ({upcomingSessions.length})
        </h2>

        {upcomingSessions.length === 0 ? (
          <div style={{
            padding: '3rem 2rem',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px dashed #cbd5e1',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.5rem',
          }}>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
              No Live Sessions Currently Scheduled
            </h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.92rem', maxWidth: '480px', lineHeight: 1.6 }}>
              There are currently no active training webinars scheduled. New interactive sessions will appear here once published by the Quality Management Directorate.
            </p>
            {isAdminOrSupervisor && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.88rem', color: '#0f5132', fontWeight: 700 }}>
                Administrator Note: You can schedule and manage live classes directly inside Course Studio.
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

      {/* Past Sessions Archive */}
      {pastSessions.length > 0 && (
        <section>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#64748b', marginBottom: '1rem' }}>
            Past Sessions and Records ({pastSessions.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {pastSessions.map((session) => (
              <div key={session.id} style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>{session.title}</h4>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>Conducted by {session.organizerName || 'Trainer'}</p>
                </div>
                <Link
                  href={`/dashboard/live/${session.id}`}
                  style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f5132', textDecoration: 'none', background: '#ecfdf5', padding: '0.45rem 0.9rem', borderRadius: '6px', border: '1px solid #a7f3d0' }}
                >
                  View Session Record and Discussion
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
