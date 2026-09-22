import Link from 'next/link'
import { requireUser } from '@/modules/auth/authorization'
import { getCertificatesForUser } from '@/modules/courses/repository'
import { getCourseById } from '@/modules/courses/repository'

export default async function CertificatesPage() {
  const user = await requireUser()
  const certificates = await getCertificatesForUser(user.id)
  const isPrivileged = user.role === 'ADMIN' || user.role === 'SUPERVISOR'

  const certificateViews = await Promise.all(
    certificates.map(async (cert) => {
      const course = await getCourseById(cert.courseId)
      return { ...cert, courseTitle: course?.title ?? 'Unknown Course', courseCode: course?.code ?? '—' }
    })
  )

  return (
    <div className="page-stack">
      <header className="portal-header">
        <div>
          <p className="eyebrow">Certificates</p>
          <h2>Completion Certificates</h2>
        </div>
        <p className="header-copy">
          View and verify your earned training completion certificates.
        </p>
        {isPrivileged && (
          <div style={{ marginTop: '1rem' }}>
            <a
              href="/verify/sample"
              target="_blank"
              rel="noopener noreferrer"
              className="button-secondary"
              style={{ padding: '0.45rem 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
            >
              👁️ Admin Preview: Certificate Template
            </a>
          </div>
        )}
      </header>

      {certificateViews.length === 0 ? (
        <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>No Certificates</p>
          <h3>No certificates earned yet</h3>
          <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto 1.5rem' }}>
            Complete your assigned training courses and pass the final post-test to earn your official verified certificates.
          </p>
          <Link
            href="/dashboard"
            className="button-primary"
            style={{ padding: '0.6rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none' }}
          >
            Go to My Courses →
          </Link>
        </section>
      ) : (
        <section className="certificate-library-grid">
          {certificateViews.map((cert) => (
            <article key={cert.id} className="certificate-card certificate-card-detailed">
              <div className="certificate-card-head">
                <div>
                  <span className="course-code">{cert.courseCode}</span>
                </div>
                <span className="status-pill" data-tone={cert.revokedAt ? 'warning' : 'success'}>
                  {cert.revokedAt ? 'Revoked' : 'Valid'}
                </span>
              </div>

              <h3>{cert.courseTitle}</h3>

              <div style={{ display: 'grid', gap: '0.4rem' }}>
                <p className="stage-meta">Certificate #{cert.certificateNumber}</p>
                <p className="stage-meta">
                  Issued: {new Date(cert.issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
                {cert.expiresAt && (
                  <p className="stage-meta">
                    Expires: {new Date(cert.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                )}
              </div>

              <a
                href={`/verify/${cert.verificationToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="secondary-link"
                style={{ width: 'fit-content' }}
              >
                Verify Certificate
              </a>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
