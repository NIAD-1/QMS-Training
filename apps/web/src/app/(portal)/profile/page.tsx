import Link from 'next/link'
import { requireUser } from '@/modules/auth/authorization'
import { getCertificatesForUser, getCourseById } from '@/modules/courses/repository'
import { RoleBadge } from '@/components/role-badge'
import { formatDirectorateName } from '@/lib/constants/directorates'
import { ProfileForm } from '@/components/profile/profile-form'
import { ChangePasswordForm } from '@/components/profile/change-password-form'

export default async function ProfilePage() {
  const user = await requireUser()
  const certificates = await getCertificatesForUser(user.id)

  const certViews = await Promise.all(
    certificates.map(async (c) => {
      const course = await getCourseById(c.courseId)
      return {
        ...c,
        courseTitle: course?.title ?? 'QMS Training Course',
        courseCode: course?.code ?? 'QMS',
      }
    })
  )

  return (
    <div className="page-stack" style={{ maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      <header className="portal-header">
        <div>
          <p className="eyebrow">Account Settings</p>
          <h2>My Staff Profile</h2>
        </div>
        <p className="header-copy">
          Manage your official identity, institutional email address, and assigned NAFDAC directorate.
        </p>
      </header>

      {/* Overview Stat Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ padding: '1.25rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Account Authority</span>
          <div style={{ marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <RoleBadge role={user.role} />
            <span style={{ fontSize: '0.85rem', color: '#334155', fontWeight: 600 }}>Active Officer</span>
          </div>
        </div>

        <div style={{ padding: '1.25rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Directorate</span>
          <div style={{ marginTop: '0.4rem', fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>
            🏛️ {formatDirectorateName(user.department)}
          </div>
        </div>

        <div style={{ padding: '1.25rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Verified Credentials</span>
          <div style={{ marginTop: '0.4rem', fontSize: '0.95rem', fontWeight: 700, color: '#059669' }}>
            🎓 {certViews.length} Certificate{certViews.length !== 1 ? 's' : ''} Issued
          </div>
        </div>
      </div>

      {/* Main Profile Edit Form */}
      <section
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '2rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          marginBottom: '2rem',
        }}
      >
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
          <p className="panel-label">Edit Credentials</p>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.2rem', color: '#0f172a' }}>
            Personal & Departmental Information
          </h3>
          <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Any modifications made here will automatically propagate across all your course enrollments, assessment attempts, completion records, and official certificates.
          </p>
        </div>

        <ProfileForm initialUser={user} />
      </section>

      {/* Change Password Section */}
      <section
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '2rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          marginBottom: '2rem',
        }}
      >
        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
          <p className="panel-label">Security Settings</p>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.2rem', color: '#0f172a' }}>
            Change Your Password
          </h3>
          <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Update your personal password for logging into the NAFDAC QMS Training Portal.
          </p>
        </div>

        <ChangePasswordForm />
      </section>

      {/* Verified Certificates Connection Status */}
      <section
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '2rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
          <div>
            <p className="panel-label">Certificate Records</p>
            <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.15rem', color: '#0f172a' }}>
              Your Linked Verified Certificates
            </h3>
          </div>
          <Link
            href="/certificates"
            style={{
              fontSize: '0.85rem',
              color: '#059669',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            Go to Certificate Library →
          </Link>
        </div>

        <div style={{ backgroundColor: '#f8fafc', padding: '1rem 1.25rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.5rem', fontSize: '0.85rem', color: '#334155', lineHeight: '1.5' }}>
          <strong>ℹ️ Dynamic Verification Guarantee: </strong>
          Your certificates are cryptographically linked to your persistent account identifier. When you update your name, email, or directorate, every certificate and its public QR verification page automatically reflects your updated credentials.
        </div>

        {certViews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b' }}>
            <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem' }}>No certificates earned yet.</p>
            <Link
              href="/courses"
              className="button-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-block' }}
            >
              Start Training Curriculum →
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {certViews.map((cert) => (
              <div
                key={cert.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '1rem 1.25rem',
                  borderRadius: '10px',
                  background: '#fcfdfd',
                  border: '1px solid #e2e8f0',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857', background: '#ecfdf5', padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                      {cert.courseCode}
                    </span>
                    <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>{cert.courseTitle}</strong>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: '#64748b', fontFamily: 'monospace' }}>
                    #{cert.certificateNumber} • Issued {new Date(cert.issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <a
                  href={`/verify/${cert.verificationToken}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '8px',
                    background: '#ecfdf5',
                    color: '#065f46',
                    border: '1px solid #a7f3d0',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                  title="Open live verified certificate to view updated name"
                >
                  🎓 View Certificate Preview ↗
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
