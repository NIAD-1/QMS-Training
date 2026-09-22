import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'

import { prisma } from '@/lib/prisma'
import { getUserById } from '@/modules/users/repository'
import { getCourseById } from '@/modules/courses/repository'
import { formatDirectorateName } from '@/lib/constants/directorates'
import { PrintCertificateButton } from './print-button'

export default async function VerifyCertificatePage({
  params,
}: Readonly<{ params: Promise<{ verificationToken: string }> }>) {
  const { verificationToken } = await params
  const token = decodeURIComponent(verificationToken)

  let cert: any
  let user: any
  let course: any
  let isValid = true
  const isSample = token === 'sample' || token === 'preview'

  if (isSample) {
    cert = {
      id: 'sample-cert-id',
      certificateNumber: 'NAF-QMS-2026-00892',
      verificationToken: 'sample',
      issuedAt: new Date(),
      expiresAt: null,
      revokedAt: null,
    }
    user = {
      id: 'sample-user',
      name: 'Dr. Fatima Abdullahi',
      email: 'f.abdullahi@nafdac.gov.ng',
      department: 'Planning, Research & Statistics',
    }
    course = {
      id: 'sample-course',
      title: 'Standard Operating Procedures (SOPs) of SOP',
      code: 'QMS-AWT-026-01',
    }
  } else {
    cert = await prisma.certificate.findUnique({
      where: { verificationToken: token },
    })

    if (!cert) {
      notFound()
    }

    user = await getUserById(cert.userId)
    course = await getCourseById(cert.courseId)
    isValid = !cert.revokedAt
  }

  const recipientDisplayName = (user?.name && !user.name.includes('@'))
    ? user.name
    : (user?.email
        ? user.email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
        : 'Staff Officer')

  return (
    <main className="verify-shell" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '2.5rem 1.5rem', alignItems: 'center' }}>
      
      {isSample && (
        <div className="no-print" style={{
          width: '100%',
          maxWidth: '900px',
          padding: '0.85rem 1.25rem',
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          color: '#1e40af',
          fontSize: '0.88rem',
          fontWeight: 600,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.2rem' }}>👁️</span>
            <span>Official Certificate Template Preview — This is exactly how certificates appear for all officers upon completing courses and passing post-tests.</span>
          </div>
          <Link href="/dashboard" style={{ fontSize: '0.82rem', color: '#1d4ed8', textDecoration: 'underline' }}>
            Return to Dashboard →
          </Link>
        </div>
      )}
      
      {/* 1. Header controls (Verification Badge and Print Button) */}
      <div className="verify-action-bar" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        width: '100%', 
        maxWidth: '900px', 
        background: 'white', 
        padding: '1.25rem 2rem', 
        borderRadius: '12px', 
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)', 
        border: '1px solid #e2e8f0', 
        gap: '1.5rem', 
        flexWrap: 'wrap' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={44} height={44} />
          <div style={{ textAlign: 'left' }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#102f55', fontWeight: 700 }}>NAFDAC QMS Academy</h3>
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>Official Certificate Verification System</p>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {isValid ? (
            <span style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              background: '#ecfdf5', 
              color: '#059669', 
              padding: '0.4rem 1rem', 
              borderRadius: '30px', 
              fontSize: '0.8rem', 
              fontWeight: 700, 
              textTransform: 'uppercase', 
              letterSpacing: '0.5px', 
              border: '1px solid #a7f3d0' 
            }}>
              <span style={{ width: '6px', height: '6px', background: '#10b981', borderRadius: '50%', display: 'inline-block' }} />
              Verified Authentic
            </span>
          ) : (
            <span style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              background: '#fef2f2', 
              color: '#dc2626', 
              padding: '0.4rem 1rem', 
              borderRadius: '30px', 
              fontSize: '0.8rem', 
              fontWeight: 700, 
              textTransform: 'uppercase', 
              letterSpacing: '0.5px', 
              border: '1px solid #fecaca' 
            }}>
              <span style={{ width: '6px', height: '6px', background: '#ef4444', borderRadius: '50%', display: 'inline-block' }} />
              Revoked / Invalid
            </span>
          )}
          
          {isValid && (
            <PrintCertificateButton
              certNumber={cert.certificateNumber}
              courseCode={course?.code}
              recipientName={recipientDisplayName}
            />
          )}
        </div>
      </div>

      {/* 2. The Certificate Card */}
      <div className="verify-print-wrapper" style={{ width: '100%', maxWidth: '900px' }}>
        <div className="printable-certificate">
          <div className="certificate-watermark" />
          <div className="certificate-border-outer">
            <div className="certificate-border-inner">
              
              {/* Header */}
              <div className="cert-header">
                <Image className="cert-logo" src="/nafdac-logo.png" alt="NAFDAC Logo" width={44} height={44} />
                <h1 className="cert-agency-name">National Agency for Food and Drug Administration and Control</h1>
                <p className="cert-subtitle">Quality Management System (QMS) Academy</p>
              </div>

              {/* Title */}
              <div className="cert-title-area">
                <p className="cert-presented-text" style={{ margin: '0 0 5px 0' }}>This is to certify that</p>
                <h2 className="cert-recipient-name">{recipientDisplayName}</h2>
                {user?.department && (
                  <p style={{ margin: '2px 0 6px 0', fontSize: '0.8rem', color: '#0f5132', fontWeight: 600, letterSpacing: '0.5px' }}>
                    {formatDirectorateName(user.department)}
                  </p>
                )}
                <div className="cert-line-divider" />
                <p className="cert-presented-text" style={{ margin: '5px 0' }}>has successfully completed the training course</p>
                <h3 className="cert-course-title">{course?.title ?? 'QMS Training Course'}</h3>
                {course?.code && (
                  <p style={{ 
                    fontFamily: "'Cinzel', serif", 
                    fontSize: '0.75rem', 
                    color: '#9d7a13', 
                    fontWeight: 600, 
                    letterSpacing: '1px', 
                    margin: '4px 0 0 0' 
                  }}>
                    COURSE IDENTIFIER: {course.code}
                  </p>
                )}
              </div>

              {/* Body */}
              <div className="cert-recipient-area" style={{ margin: '5px 0' }}>
                <p className="cert-course-desc">
                  Having satisfied all course prerequisites, completed all learning sections, and demonstrated proficiency by passing the required Quality Management System assessment.
                </p>
              </div>

              {/* Footer */}
              <div className="cert-footer">
                
                {/* Director General Signature */}
                <div className="cert-sign-block">
                  <div className="cert-signature">
                    Prof. M. C. Adeyeye
                  </div>
                  <div className="cert-sign-line" />
                  <div className="cert-sign-title">Director-General (NAFDAC)</div>
                </div>

                {/* Golden Seal */}
                <div className="cert-seal-block">
                  <div className="seal-ribbon-left" />
                  <div className="seal-ribbon-right" />
                  <div className="gold-seal">
                    <div className="gold-seal-inner">
                      <span>NAFDAC</span>
                      <span style={{ fontSize: '0.4rem', borderTop: '1px solid #102f55', borderBottom: '1px solid #102f55', padding: '1px 0', margin: '2px 0' }}>QMS</span>
                      <span>CERTIFIED</span>
                    </div>
                  </div>
                </div>

                {/* QMS Lead Signature */}
                <div className="cert-sign-block">
                  <div className="cert-signature">
                    Pharm. Adesanya
                  </div>
                  <div className="cert-sign-line" />
                  <div className="cert-sign-title">QM Manager</div>
                </div>

              </div>

              {/* Meta tags */}
              <div className="cert-meta-tag">
                CERTIFICATE ID: {cert.certificateNumber}
              </div>
              <div className="cert-meta-verify">
                VERIFIED ISSUE DATE: {new Date(cert.issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* 3. Detailed Verification Audit Details */}
      <section className="verify-panel" style={{ 
        width: '100%', 
        maxWidth: '900px', 
        textAlign: 'left', 
        background: 'white', 
        border: '1px solid #e2e8f0', 
        borderRadius: '12px', 
        padding: '2rem', 
        boxShadow: '0 4px 20px rgba(0,0,0,0.02)' 
      }}>
        <h3 style={{ 
          fontSize: '1.15rem', 
          color: '#102f55', 
          borderBottom: '1px solid #e2e8f0', 
          paddingBottom: '0.75rem', 
          marginBottom: '1.5rem', 
          marginTop: 0, 
          fontWeight: 700 
        }}>
          Verification Transcript & Registry Logs
        </h3>
        
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.25rem 2rem', margin: 0 }}>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Recipient Name</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', margin: '0.2rem 0 0' }}>{user?.name ?? '—'}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Official Email Address</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', margin: '0.2rem 0 0' }}>{user?.email ?? '—'}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>NAFDAC Directorate</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', margin: '0.2rem 0 0' }}>{formatDirectorateName(user?.department)}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Course Title & Code</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', margin: '0.2rem 0 0' }}>{course?.title ?? '—'} ({course?.code ?? '—'})</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Certificate Number</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', margin: '0.2rem 0 0', fontFamily: 'monospace' }}>{cert.certificateNumber}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Issue Timestamp</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', margin: '0.2rem 0 0' }}>{new Date(cert.issuedAt).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Expiration Status</dt>
            <dd style={{ fontSize: '0.95rem', fontWeight: 600, color: cert.expiresAt && new Date() > new Date(cert.expiresAt) ? '#dc2626' : '#0f172a', margin: '0.2rem 0 0' }}>
              {cert.expiresAt ? new Date(cert.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Never Expires (QMS Standard)'}
            </dd>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <dt style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, marginBottom: '0.25rem' }}>Verification Token</dt>
            <dd style={{ 
              fontSize: '0.8rem', 
              color: '#475569', 
              margin: 0, 
              fontFamily: 'monospace', 
              wordBreak: 'break-all', 
              background: '#f8fafc', 
              padding: '0.6rem 0.8rem', 
              borderRadius: '6px', 
              border: '1px solid #e2e8f0' 
            }}>{cert.verificationToken}</dd>
          </div>
        </dl>
      </section>

      <div className="no-print" style={{ marginTop: '1rem' }}>
        <Link href="/dashboard" style={{ color: '#0d83c2', fontWeight: 600, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Return to Dashboard
        </Link>
      </div>
    </main>
  )
}
