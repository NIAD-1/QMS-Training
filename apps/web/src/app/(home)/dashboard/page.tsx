import Link from 'next/link'
import { requireUser } from '@/modules/auth/authorization'
import { getMandatoryTrainingForUser } from '@/modules/courses/repository'
import { getUnreadNotificationCount } from '@/modules/notifications/repository'
import type { UserRole } from '@/modules/users/types'

type HomeModule = {
  id: string
  label: string
  href: string
  bgTint: string
  borderColor: string
  iconColor: string
  roles: UserRole[]
  badge?: string
}

const homeModules: HomeModule[] = [
  {
    id: 'mandatory',
    label: 'NAFDAC Mandatory Training',
    href: '/dashboard/mandatory',
    bgTint: '#d5efd8',
    borderColor: '#2e7d32',
    iconColor: '#1b5e20',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    id: 'catalogue',
    label: 'Browse the Catalogue',
    href: '/dashboard/catalogue',
    bgTint: '#d8f1dc',
    borderColor: '#388e3c',
    iconColor: '#1b5e20',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    id: 'record',
    label: 'My learning record',
    href: '/dashboard/progress',
    bgTint: '#d5ebfa',
    borderColor: '#0284c7',
    iconColor: '#0369a1',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    id: 'interests',
    label: 'My interests & Waiting lists',
    href: '/dashboard/live',
    bgTint: '#fdf2cb',
    borderColor: '#eab308',
    iconColor: '#a16207',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    id: 'programmes',
    label: 'Global Programmes',
    href: '/courses',
    bgTint: '#fee4cb',
    borderColor: '#f97316',
    iconColor: '#c2410c',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  {
    id: 'tutorials',
    label: 'Video Tutorials',
    href: '/dashboard/live',
    bgTint: '#fadcdb',
    borderColor: '#ef4444',
    iconColor: '#b91c1c',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    id: 'dg_playlist',
    label: 'DG playlist',
    href: '/dashboard/mandatory',
    bgTint: '#d5ebfa',
    borderColor: '#0284c7',
    iconColor: '#0369a1',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN'],
  },
  {
    id: 'catalogue_2026',
    label: 'iLearn Catalogue 2026',
    href: '/dashboard/catalogue',
    bgTint: '#e0f2fe',
    borderColor: '#0ea5e9',
    iconColor: '#0284c7',
    badge: 'NEW!',
    roles: ['LEARNER', 'SUPERVISOR', 'ADMIN', 'AUDITOR'],
  },
  // Administrative tiles (Visible to Supervisors and Admins)
  {
    id: 'team',
    label: 'Team Oversight',
    href: '/team',
    bgTint: '#fef3c7',
    borderColor: '#d97706',
    iconColor: '#b45309',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    id: 'studio',
    label: 'Course Studio',
    href: '/admin/courses',
    bgTint: '#ede9fe',
    borderColor: '#8b5cf6',
    iconColor: '#6d28d9',
    roles: ['SUPERVISOR', 'ADMIN'],
  },
  {
    id: 'users',
    label: 'Staff Management',
    href: '/admin/users',
    bgTint: '#e0e7ff',
    borderColor: '#6366f1',
    iconColor: '#4338ca',
    roles: ['ADMIN'],
  },
  {
    id: 'analytics',
    label: 'Compliance Reports',
    href: '/reporting',
    bgTint: '#ccfbf1',
    borderColor: '#14b8a6',
    iconColor: '#0f766e',
    roles: ['ADMIN', 'SUPERVISOR', 'AUDITOR'],
  },
  {
    id: 'audit',
    label: 'Audit Trail',
    href: '/audit',
    bgTint: '#d1fae5',
    borderColor: '#10b981',
    iconColor: '#047857',
    roles: ['AUDITOR', 'ADMIN'],
  },
]

function HandDrawnIcon({ id, color }: { id: string; color: string }) {
  switch (id) {
    case 'mandatory':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="50" r="42" strokeWidth="3.5" />
          <circle cx="50" cy="50" r="34" strokeDasharray="3 3" />
          <path d="M22 42h56v16H22z" fill="#ffffff" fillOpacity="0.8" />
          <text x="50" y="54" textAnchor="middle" fontSize="11" fontWeight="900" fontFamily="sans-serif" fill={color} stroke="none" letterSpacing="0.5">
            MANDATORY
          </text>
        </svg>
      )
    case 'catalogue':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 28h24l6 8h36a2 2 0 0 1 2 2v38a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V30a2 2 0 0 1 2-2z" />
          <path d="M24 20h22l6 8" />
          <circle cx="58" cy="54" r="14" fill="#ffffff" fillOpacity="0.8" strokeWidth="3" />
          <line x1="68" y1="64" x2="82" y2="78" strokeWidth="4.5" />
        </svg>
      )
    case 'record':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="24" width="56" height="62" rx="4" fill="#ffffff" fillOpacity="0.8" />
          <path d="M38 24v-8a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8" strokeWidth="2.5" />
          <circle cx="42" cy="46" r="10" />
          <path d="M28 68c0-8 8-12 14-12s14 4 14 12" />
          <line x1="62" y1="42" x2="72" y2="42" strokeWidth="2.5" />
          <line x1="62" y1="52" x2="72" y2="52" strokeWidth="2.5" />
          <line x1="30" y1="76" x2="70" y2="76" strokeWidth="2.5" />
        </svg>
      )
    case 'interests':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="24" y="22" width="46" height="64" rx="4" fill="#ffffff" fillOpacity="0.8" />
          <path d="M38 22V15h18v7" strokeWidth="2.5" />
          <line x1="32" y1="36" x2="62" y2="36" strokeWidth="2.5" />
          <line x1="32" y1="46" x2="62" y2="46" strokeWidth="2.5" />
          <line x1="32" y1="56" x2="52" y2="56" strokeWidth="2.5" />
          <circle cx="68" cy="68" r="16" fill="#ffffff" strokeWidth="3" />
          <polyline points="68,58 68,68 76,68" strokeWidth="2.5" />
        </svg>
      )
    case 'programmes':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="30" fill="#ffffff" fillOpacity="0.7" />
          <ellipse cx="48" cy="48" rx="14" ry="30" strokeWidth="2" />
          <line x1="18" y1="48" x2="78" y2="48" strokeWidth="2" />
          {/* People silhouettes holding hands */}
          <circle cx="48" cy="74" r="5" fill={color} />
          <circle cx="34" cy="76" r="4.5" fill={color} />
          <circle cx="62" cy="76" r="4.5" fill={color} />
          <path d="M28 92c0-5 6-8 12-8h16c6 0 12 3 12 8" strokeWidth="2.5" />
        </svg>
      )
    case 'tutorials':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="24" width="64" height="46" rx="4" fill="#ffffff" fillOpacity="0.8" />
          <path d="M36 70l-6 12h40l-6-12" strokeWidth="2.5" />
          <line x1="28" y1="82" x2="72" y2="82" strokeWidth="3" />
          {/* Play screen badge */}
          <circle cx="50" cy="47" r="14" fill={color} stroke="none" />
          <polygon points="46,40 58,47 46,54" fill="#ffffff" stroke="none" />
        </svg>
      )
    case 'dg_playlist':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <text x="32" y="62" fontSize="38" fontWeight="900" fontFamily="sans-serif" fill={color} stroke="none">
            DG
          </text>
          <polygon points="70,40 86,52 70,64" fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      )
    case 'catalogue_2026':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="24" y="18" width="52" height="66" rx="4" fill="#0284c7" stroke={color} strokeWidth="2.5" />
          <rect x="28" y="22" width="44" height="58" rx="2" fill="#ffffff" stroke="none" />
          <circle cx="50" cy="46" r="14" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
          <text x="50" y="50" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0284c7" stroke="none">
            QMS
          </text>
          <path d="M30 68h40v6H30z" fill="#0284c7" stroke="none" />
          <text x="50" y="73" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#ffffff" stroke="none">
            2026
          </text>
          {/* Red starburst badge */}
          <circle cx="72" cy="22" r="12" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
          <text x="72" y="25" textAnchor="middle" fontSize="7" fontWeight="900" fill="#ffffff" stroke="none">
            NEW!
          </text>
        </svg>
      )
    case 'team':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="36" r="12" />
          <path d="M26 72c0-10 10-16 24-16s24 6 24 16" />
          <circle cx="24" cy="42" r="8" />
          <path d="M10 70c0-6 6-10 14-10" />
          <circle cx="76" cy="42" r="8" />
          <path d="M90 70c0-6-6-10-14-10" />
        </svg>
      )
    case 'studio':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="18" y="20" width="64" height="46" rx="4" fill="#ffffff" fillOpacity="0.8" />
          <line x1="32" y1="66" x2="20" y2="88" strokeWidth="3" />
          <line x1="68" y1="66" x2="80" y2="88" strokeWidth="3" />
          <line x1="50" y1="66" x2="50" y2="84" strokeWidth="3" />
          <circle cx="36" cy="38" r="6" fill={color} />
          <line x1="48" y1="36" x2="72" y2="36" strokeWidth="2.5" />
          <line x1="48" y1="46" x2="66" y2="46" strokeWidth="2.5" />
        </svg>
      )
    case 'users':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="32" r="14" />
          <path d="M20 78c0-14 13-22 30-22s30 8 30 22" />
          <line x1="20" y1="78" x2="80" y2="78" strokeWidth="3" />
        </svg>
      )
    case 'analytics':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="16" width="68" height="68" rx="6" fill="#ffffff" fillOpacity="0.8" />
          <line x1="28" y1="68" x2="28" y2="52" strokeWidth="7" strokeLinecap="square" />
          <line x1="42" y1="68" x2="42" y2="38" strokeWidth="7" strokeLinecap="square" />
          <line x1="56" y1="68" x2="56" y2="28" strokeWidth="7" strokeLinecap="square" />
          <polyline points="28,48 42,34 56,24 72,20" strokeWidth="3" />
        </svg>
      )
    case 'audit':
      return (
        <svg width="58" height="58" viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 16L24 26v24c0 18 11 32 26 36 15-4 26-18 26-36V26L50 16z" fill="#ffffff" fillOpacity="0.8" />
          <polyline points="38,50 46,58 64,38" strokeWidth="4" />
        </svg>
      )
    default:
      return null
  }
}

export default async function DashboardPage() {
  const user = await requireUser()
  const [unreadNotifications, assignedTraining] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getMandatoryTrainingForUser(user.id),
  ])

  const visibleModules = homeModules.filter((module) => module.roles.includes(user.role))
  const firstName = user.name.split(' ')[0]

  return (
    <div style={{ backgroundColor: '#fcfcfc', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      
      {/* ── Top Notice Bar (From Reference Screenshot) ────────────────────────── */}
      <div style={{
        backgroundColor: '#fef9e7',
        borderBottom: '1px solid #faeec7',
        color: '#713f12',
        padding: '0.45rem 1.5rem',
        fontSize: '0.8rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>ℹ️</span>
          <span>
            NAFDAC Quality Management System (QMS) Academy • Ensuring public health safety through continuous quality excellence.
          </span>
        </div>
        <span style={{ cursor: 'pointer', opacity: 0.6, fontSize: '0.9rem' }}>✕</span>
      </div>

      {/* ── Iconic iLearn Colorful Hero Banner ───────────────────────────────── */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          minHeight: '220px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2.5rem 1.5rem',
          // Distinct organic color bands matching Image 2: Coral Red -> Sand Apricot -> Royal Azure Blue
          background: 'linear-gradient(105deg, #e65142 0%, #eb5b4a 30%, #f4ac79 33%, #f3ba88 64%, #1f72ba 67%, #1a64a8 100%)',
          color: '#ffffff',
          boxShadow: 'inset 0 -4px 12px rgba(0,0,0,0.06)',
        }}
        role="banner"
      >
        {/* Left hand-drawn white doodle whirl */}
        <div style={{
          position: 'absolute',
          left: '8%',
          top: '30%',
          opacity: 0.85,
          pointerEvents: 'none',
        }}>
          <svg width="84" height="64" viewBox="0 0 100 80" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round">
            <path d="M20,15 C45,5 85,10 80,30 C75,50 30,55 35,65 C40,75 70,75 75,70" />
            <ellipse cx="50" cy="20" rx="35" ry="12" strokeWidth="2.5" />
            <path d="M40 32 L48 70" strokeWidth="2.5" />
            <path d="M60 32 L54 70" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Right hand-drawn white doodle whirl */}
        <div style={{
          position: 'absolute',
          right: '8%',
          top: '30%',
          opacity: 0.85,
          pointerEvents: 'none',
        }}>
          <svg width="84" height="64" viewBox="0 0 100 80" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round">
            <path d="M20,15 C45,5 85,10 80,30 C75,50 30,55 35,65 C40,75 70,75 75,70" />
            <ellipse cx="50" cy="20" rx="35" ry="12" strokeWidth="2.5" />
            <path d="M40 32 L48 70" strokeWidth="2.5" />
            <path d="M60 32 L54 70" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Center Text: GET CURIOUS with handwritten looped underline */}
        <div style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
          <h1
            style={{
              fontFamily: "'Comic Sans MS', 'Chalkboard SE', 'Caveat', 'Marker Felt', cursive, sans-serif",
              fontSize: 'clamp(3.2rem, 7vw, 5.2rem)',
              fontWeight: 900,
              color: '#111827',
              margin: '0',
              lineHeight: 1,
              letterSpacing: '-0.02em',
              display: 'inline-block',
              position: 'relative',
              textShadow: '0 1px 2px rgba(255,255,255,0.4)',
            }}
          >
            GET CURIOUS
            {/* Hand-drawn white looped underline matching reference */}
            <svg
              style={{
                position: 'absolute',
                left: '-5%',
                bottom: '-24px',
                width: '110%',
                height: '42px',
                pointerEvents: 'none',
              }}
              viewBox="0 0 320 40"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 24 C 60 12, 140 8, 220 18 C 260 23, 290 26, 310 18 C 300 32, 240 34, 180 30 C 100 24, 40 30, 20 26" />
            </svg>
          </h1>

          <p
            style={{
              fontFamily: "'Comic Sans MS', 'Chalkboard SE', 'Marker Felt', cursive, sans-serif",
              fontSize: 'clamp(1.4rem, 3.2vw, 2.3rem)',
              fontWeight: 800,
              color: '#111827',
              margin: '1.75rem 0 0',
              letterSpacing: '-0.01em',
              textShadow: '0 1px 2px rgba(255,255,255,0.4)',
            }}
          >
            When iLearn, NAFDAC learns
          </p>
        </div>
      </section>

      {/* ── Solid Blue Greeting Ribbon (Reference Style) ────────────────────── */}
      <section
        style={{
          backgroundColor: '#0072bc',
          color: '#ffffff',
          padding: '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          fontSize: '0.98rem',
          fontWeight: 600,
          letterSpacing: '0.01em',
          boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
        }}
        aria-label="Personalized greeting"
      >
        <span>Hello {firstName}, what sparks your curiosity today?</span>
        {unreadNotifications > 0 && (
          <Link
            href="/notifications"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.25)',
              color: '#ffffff',
              padding: '0.15rem 0.65rem',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 800,
              textDecoration: 'none',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {unreadNotifications} new
          </Link>
        )}
      </section>

      {/* ── Circular Hand-Drawn Module Icon Row (Exact Replica of Reference) ──── */}
      <section
        style={{
          backgroundColor: '#ffffff',
          padding: '2.5rem 1.5rem 3rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem 2rem',
        }}
        aria-label="Learning options"
        role="navigation"
      >
        {visibleModules.map((module) => (
          <Link
            key={module.id}
            href={module.href}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '120px',
              textDecoration: 'none',
              color: 'inherit',
              transition: 'transform 0.2s ease',
              textAlign: 'center',
            }}
            className="ilearn-tile"
          >
            {/* The circular tinted badge */}
            <div
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                backgroundColor: module.bgTint,
                border: `2px solid ${module.borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.75rem',
                boxShadow: '0 3px 8px rgba(0,0,0,0.04)',
                position: 'relative',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
              className="ilearn-circle"
            >
              <HandDrawnIcon id={module.id} color={module.iconColor} />
            </div>

            {/* Label below circle */}
            <span
              style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: 1.25,
                textAlign: 'center',
              }}
            >
              {module.label}
            </span>
          </Link>
        ))}
      </section>

      {/* ── Active Training Strip (Direct Course Launch) ────────────────────── */}
      {assignedTraining.length > 0 && (
        <section style={{ maxWidth: '1100px', margin: '2.5rem auto', padding: '0 1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.4rem' }}>🎓</span> My Assigned Curriculum ({assignedTraining.length})
            </h2>
            <Link href="/dashboard/mandatory" style={{ color: '#0072bc', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none' }}>
              View All Courses →
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {assignedTraining.map((item) => (
              <Link
                key={item.id}
                href={`/courses/${encodeURIComponent(item.code)}`}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0072bc', backgroundColor: '#e0f2fe', padding: '0.2rem 0.55rem', borderRadius: '4px' }}>
                    {item.code}
                  </span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: item.status === 'COMPLETED' ? '#065f46' : '#0369a1', backgroundColor: item.status === 'COMPLETED' ? '#ecfdf5' : '#f0f9ff', padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                    {item.statusLabel}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.35 }}>
                  {item.title}
                </h3>

                <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', gap: '0.5rem' }}>
                  <span>{item.moduleCount} modules</span>
                  <span>•</span>
                  <span>{item.lessonCount} lessons</span>
                  <span>•</span>
                  <span>{item.durationLabel}</span>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>
                    <span>Curriculum Progress</span>
                    <span>{item.progressPercent}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${item.progressPercent}%`, height: '100%', backgroundColor: '#0072bc', borderRadius: '999px' }} />
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.7rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: item.status === 'COMPLETED' ? '#f0fdf4' : '#0072bc',
                    color: item.status === 'COMPLETED' ? '#065f46' : '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    textAlign: 'center',
                    border: item.status === 'COMPLETED' ? '1px solid #86efac' : 'none',
                  }}
                >
                  {item.status === 'COMPLETED' ? 'Review Course 🎓' : item.progressPercent > 0 ? 'Resume Training →' : 'Start Course ▶'}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Solid Blue Quick Footer (Matching Reference Screenshot) ──────────── */}
      <footer
        style={{
          backgroundColor: '#0072bc',
          color: '#ffffff',
          padding: '2.5rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.5rem',
          marginTop: '3rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', alignItems: 'center' }}>
          {/* Support / Contact Icon */}
          <Link
            href="/help"
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              border: '2px solid rgba(255,255,255,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              textDecoration: 'none',
              transition: 'background 0.2s',
            }}
            title="Contact Support"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </Link>

          {/* FAQ Bubble Icon */}
          <Link
            href="/help"
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              border: '2px solid rgba(255,255,255,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 800,
              fontSize: '0.85rem',
              letterSpacing: '0.05em',
            }}
            title="Frequently Asked Questions"
          >
            FAQ
          </Link>

          {/* Video Tutorial Icon */}
          <Link
            href="/dashboard/live"
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              border: '2px solid rgba(255,255,255,0.7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              textDecoration: 'none',
            }}
            title="Video Tutorials & Live Training"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
              <polygon points="10,8 16,10 10,12" fill="currentColor" />
            </svg>
          </Link>
        </div>

        <div style={{ fontSize: '0.78rem', opacity: 0.8, textAlign: 'center' }}>
          National Agency for Food and Drug Administration and Control (NAFDAC) • Quality Management System Academy
        </div>
      </footer>

      <style>{`
        .ilearn-tile:hover {
          transform: translateY(-4px);
        }
        .ilearn-tile:hover .ilearn-circle {
          transform: scale(1.06);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
        }
      `}</style>
    </div>
  )
}
