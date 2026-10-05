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
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      background: '#f8fafc',
      color: '#0f172a',
    }}>
      {/* Official Federal Government Top Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 2.5rem',
        borderBottom: '2px solid #0f5132',
        background: '#ffffff',
        position: 'sticky',
        top: 0,
        zIndex: 10,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC Official Insignia" width={48} height={48} priority />
          <div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f5132', letterSpacing: '-0.01em' }}>
              NAFDAC Quality Management System Academy
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              National Agency for Food and Drug Administration and Control
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link href="/verify" style={{
            fontSize: '0.85rem',
            color: '#475569',
            fontWeight: 600,
            padding: '0.5rem 1rem',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
          }}>
            Verify Certificate
          </Link>
          <Link href="/login" style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '0.55rem 1.4rem',
            borderRadius: '6px',
            background: '#0f5132',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '0.85rem',
            textDecoration: 'none',
          }}>
            Staff Sign In
          </Link>
        </div>
      </header>

      {/* Main Portal Banner */}
      <section style={{
        padding: '4rem 2.5rem 3.5rem',
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
      }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{
            display: 'inline-block',
            padding: '0.3rem 0.9rem',
            background: '#ebf7ee',
            color: '#0f5132',
            fontSize: '0.75rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            borderRadius: '4px',
            marginBottom: '1.25rem',
            border: '1px solid #d9efe5',
          }}>
            Official Institutional Training Portal
          </div>

          <h1 style={{
            fontSize: 'clamp(2rem, 4vw, 2.75rem)',
            fontWeight: 800,
            color: '#0f172a',
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            margin: '0 0 1.25rem',
          }}>
            Quality Management System Compliance and Staff Certification
          </h1>

          <p style={{
            fontSize: '1.05rem',
            color: '#475569',
            lineHeight: 1.7,
            maxWidth: '720px',
            margin: '0 auto 2.25rem',
          }}>
            Statutory training platform for NAFDAC regulatory officers. Complete mandatory Standard Operating Procedures (SOPs), participate in accredited modules, complete pre- and post-test assessments, and maintain continuous institutional quality standards.
          </p>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/login" style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0.85rem 2.25rem',
              borderRadius: '6px',
              background: '#0f5132',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.95rem',
              textDecoration: 'none',
            }}>
              Access Training Portal
            </Link>
            <Link href="/verify" style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0.85rem 1.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.95rem',
              textDecoration: 'none',
              background: '#ffffff',
            }}>
              Public Certificate Registry
            </Link>
          </div>
        </div>
      </section>

      {/* Core Regulatory Pillars */}
      <section style={{
        maxWidth: '1100px',
        margin: '0 auto',
        padding: '3.5rem 2rem',
        width: '100%',
      }}>
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.4rem' }}>
            System Modules and Regulatory Training Structure
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>
            Structured in compliance with ISO 9001:2015 institutional quality benchmarks and NAFDAC operational guidelines.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.5rem',
        }}>
          {[
            {
              title: 'Standard Operating Procedures',
              desc: 'Mandatory instructional modules covering standard operating procedures and technical regulatory documentation.',
            },
            {
              title: 'Pre-Test and Post-Test Evaluation',
              desc: 'Standardized assessment instruments measuring baseline comprehension and final mastery before qualification.',
            },
            {
              title: 'Institutional Certification',
              desc: 'Official Certificate of Completion awarded upon satisfying all required syllabus milestones and passing final tests.',
            },
            {
              title: 'Compliance and Audit Governance',
              desc: 'Centralized registry of training records, attendance verifications, and compliance monitoring across all directorates.',
            },
          ].map((pillar) => (
            <div key={pillar.title} style={{
              padding: '1.5rem',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
            }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f5132', margin: '0 0 0.5rem' }}>
                {pillar.title}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6, margin: 0 }}>
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Institutional Notice */}
      <section style={{
        maxWidth: '1100px',
        margin: '0 auto 3rem',
        padding: '0 2rem',
        width: '100%',
      }}>
        <div style={{
          padding: '1.25rem 1.5rem',
          borderRadius: '6px',
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderLeft: '4px solid #0f5132',
        }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f5132', marginBottom: '0.25rem' }}>
            Notice for Regulatory Officers and Staff
          </div>
          <p style={{ fontSize: '0.8rem', color: '#475569', margin: 0, lineHeight: 1.6 }}>
            Access to this portal is restricted to authorized personnel of the National Agency for Food and Drug Administration and Control. All assessment attempts, training session attendance, and certificate issuances are recorded in the central compliance audit log.
          </p>
        </div>
      </section>

      {/* Official Footer */}
      <footer style={{
        marginTop: 'auto',
        background: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        padding: '2rem 2.5rem',
        fontSize: '0.8rem',
        color: '#64748b',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          <p style={{ margin: '0 0 0.5rem', fontWeight: 600, color: '#334155' }}>
            National Agency for Food and Drug Administration and Control (NAFDAC)
          </p>
          <p style={{ margin: '0 0 0.5rem' }}>
            Directorate of Quality Management Systems | Plot 2032, Olusegun Obasanjo Way, Wuse Zone 7, Abuja, Nigeria
          </p>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>
            Federal Republic of Nigeria. Official Regulatory Portal. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  )
}
