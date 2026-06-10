import { notFound } from 'next/navigation'

import { adminDb } from '@/lib/firebase-admin'
import { getUserById } from '@/modules/users/repository'
import { getCourseById } from '@/modules/courses/repository'

function formatDate(value: string | null) {
  if (!value) return 'No expiry recorded'
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default async function VerifyCertificatePage({
  params,
}: Readonly<{ params: Promise<{ verificationToken: string }> }>) {
  const { verificationToken } = await params
  const token = decodeURIComponent(verificationToken)

  const snapshot = await adminDb
    .collection('certificates')
    .where('verificationToken', '==', token)
    .limit(1)
    .get()

  if (snapshot.empty) {
    notFound()
  }

  const certDoc = snapshot.docs[0]
  const cert = certDoc.data()

  const user = await getUserById(cert.userId)
  const course = await getCourseById(cert.courseId)

  const isValid = !cert.revokedAt
  const stateLabel = isValid ? 'Valid' : 'Revoked'

  return (
    <main className="verify-shell">
      <section className="verify-panel">
        <div className="detail-hero-topline" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <p className="panel-label">Certificate Verification</p>
          <span className="status-pill" data-tone={isValid ? 'success' : 'warning'}>
            {stateLabel}
          </span>
        </div>
        <div>
          <h1>{course?.title ?? 'Training Course'}</h1>
          <p>{cert.certificateNumber}</p>
        </div>
        <dl className="verify-grid">
          <div>
            <dt>Learner</dt>
            <dd>{user?.name ?? 'Unknown'}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user?.email ?? '—'}</dd>
          </div>
          <div>
            <dt>Course</dt>
            <dd>{course?.code ?? '—'}</dd>
          </div>
          <div>
            <dt>Issued</dt>
            <dd>{formatDate(cert.issuedAt)}</dd>
          </div>
          <div>
            <dt>Expires</dt>
            <dd>{formatDate(cert.expiresAt)}</dd>
          </div>
          <div>
            <dt>Verification Token</dt>
            <dd>{cert.verificationToken}</dd>
          </div>
        </dl>
      </section>
    </main>
  )
}
