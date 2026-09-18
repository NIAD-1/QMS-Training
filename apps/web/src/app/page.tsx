import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/modules/auth/session'

export default async function HomePage() {
  const user = await getCurrentUser()
  if (user) {
    redirect('/dashboard')
  }

  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Inter, system-ui, sans-serif',
      background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 50%, #e6f4ea 100%)',
    }}>
      {/* Topbar */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 2rem',
        borderBottom: '1px solid rgba(15, 108, 78, 0.08)',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={40} height={40} priority />
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f5132', letterSpacing: '-0.01em' }}>
              NAFDAC QMS Academy
            </div>
            <div style={{ fontSize: '0.65rem', fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Quality Management System
            </div>
          </div>
        </div>
        <Link href="/login" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.6rem 1.5rem',
          borderRadius: '8px',
          background: 'linear-gradient(135deg, #059669, #047857)',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: '0.85rem',
          textDecoration: 'none',
          boxShadow: '0 4px 14px rgba(5, 150, 105, 0.25)',
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}>
          Sign In →
        </Link>
      </header>

      {/* Hero Section */}
      <section style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        padding: 'clamp(3rem, 8vw, 6rem) clamp(1.5rem, 4vw, 4rem)',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Animated background blobs */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', width: '24rem', height: '24rem',
            left: '-6rem', top: '-4rem', borderRadius: '50%',
            background: 'rgba(167, 243, 208, 0.4)',
            animation: 'floatBlob 18s ease-in-out infinite',
          }} />
          <div style={{
            position: 'absolute', width: '30rem', height: '30rem',
            right: '-10rem', bottom: '-12rem', borderRadius: '50%',
            background: 'rgba(5, 150, 105, 0.15)',
            animation: 'floatBlob 22s ease-in-out infinite reverse',
          }} />
          <div style={{
            position: 'absolute', width: '16rem', height: '16rem',
            right: '15%', top: '-6rem', borderRadius: '50%',
            background: 'rgba(254, 243, 199, 0.5)',
            animation: 'floatBlob 16s ease-in-out infinite 4s',
          }} />
        </div>

        <div style={{
          position: 'relative', zIndex: 1,
          textAlign: 'center',
          maxWidth: '720px',
        }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC Seal" width={90} height={90} priority style={{ marginBottom: '1.5rem' }} />
          
          <p style={{
            fontSize: '0.8rem', fontWeight: 800,
            color: '#059669', textTransform: 'uppercase',
            letterSpacing: '0.16em', marginBottom: '1rem',
          }}>
            NAFDAC Quality Management System
          </p>

          <h1 style={{
            fontSize: 'clamp(2.4rem, 5vw, 4rem)',
            fontWeight: 900, color: '#0f172a',
            lineHeight: 1.08, letterSpacing: '-0.04em',
            margin: '0 0 1.25rem',
          }}>
            Learn{' '}
            <span style={{ color: '#059669', fontStyle: 'italic' }}>More,</span>
            <br />
            Deliver Excellence
          </h1>

          <p style={{
            fontSize: '1.1rem', color: '#475569',
            lineHeight: 1.7, maxWidth: '580px',
            margin: '0 auto 2.5rem',
          }}>
            Centralized training delivery, progress tracking, live learning sessions, assessment, and certification across all NAFDAC departments.
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/login" style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.95rem 2.5rem', borderRadius: '12px',
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: '#ffffff', fontWeight: 700, fontSize: '1.05rem',
              textDecoration: 'none',
              boxShadow: '0 12px 28px rgba(5, 150, 105, 0.25)',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}>
              Get Started →
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1.5rem',
        padding: '3rem clamp(1.5rem, 4vw, 4rem)',
        borderTop: '1px solid rgba(15, 108, 78, 0.08)',
        background: 'rgba(255, 255, 255, 0.7)',
      }}>
        {[
          { icon: '📚', title: 'Courses & SOP Training', desc: 'Self-paced modules powered by Microsoft Stream video delivery.' },
          { icon: '📝', title: 'Assessments & Quizzes', desc: 'Pre-test and post-test knowledge checks tied to every course.' },
          { icon: '🏅', title: 'Certificates', desc: 'Automated certificate generation on course completion.' },
          { icon: '📊', title: 'Compliance Reporting', desc: 'Org-wide dashboards for training progress and audit trails.' },
        ].map((f) => (
          <div key={f.title} style={{
            padding: '1.5rem',
            borderRadius: '14px',
            border: '1px solid #d9efe5',
            background: '#ffffff',
            boxShadow: '0 4px 14px rgba(15, 81, 50, 0.04)',
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>{f.icon}</div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f5132', margin: '0 0 0.4rem' }}>{f.title}</h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '1.5rem 1rem',
        fontSize: '0.78rem',
        color: '#94a3b8',
        borderTop: '1px solid rgba(15, 108, 78, 0.06)',
      }}>
        © {new Date().getFullYear()} National Agency for Food and Drug Administration and Control. All rights reserved.
      </footer>

      <style>{`
        @keyframes floatBlob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(6px, -10px) scale(1.04); }
          66% { transform: translate(-4px, 8px) scale(0.97); }
        }
      `}</style>
    </main>
  )
}
