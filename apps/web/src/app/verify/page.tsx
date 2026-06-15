import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { adminDb } from '@/lib/firebase-admin'

export default async function VerifyCertificatePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const token = params.token as string

  if (!token) {
    return (
      <div className="landing-layout" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ maxWidth: '400px', width: '100%', textAlign: 'center' }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC" width={80} height={80} style={{ margin: '0 auto 2rem' }} />
          <h2>Certificate Verification</h2>
          <p style={{ color: '#64748b', marginBottom: '2rem' }}>Please enter a valid verification token to verify a certificate.</p>
          <form style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input type="text" name="token" placeholder="Verification Token..." required style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <button type="submit" className="button-primary">Verify Certificate</button>
          </form>
          <div style={{ marginTop: '2rem' }}>
            <Link href="/" style={{ color: '#2563eb', fontWeight: 500 }}>Return Home</Link>
          </div>
        </div>
      </div>
    )
  }

  const certSnapshot = await adminDb
    .collection('certificates')
    .where('verificationToken', '==', token)
    .limit(1)
    .get()

  if (certSnapshot.empty) {
    return (
      <div className="landing-layout" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ maxWidth: '400px', width: '100%', textAlign: 'center' }}>
          <Image src="/nafdac-logo.png" alt="NAFDAC" width={80} height={80} style={{ margin: '0 auto 2rem' }} />
          <h2>Certificate Not Found</h2>
          <p style={{ color: '#ef4444', marginBottom: '2rem', background: '#fef2f2', padding: '1rem', borderRadius: '8px' }}>
            The provided token does not match any valid NAFDAC training certificate.
          </p>
          <Link href="/verify" className="button-secondary">Try Another Token</Link>
        </div>
      </div>
    )
  }

  const certDoc = certSnapshot.docs[0].data()
  const userDoc = await adminDb.collection('users').doc(certDoc.userId).get()
  const courseDoc = await adminDb.collection('courses').doc(certDoc.courseId).get()

  const userName = userDoc.exists ? userDoc.data()?.name : 'Unknown User'
  const courseTitle = courseDoc.exists ? courseDoc.data()?.title : 'Unknown Course'

  const issueDate = new Date(certDoc.issuedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const isExpired = certDoc.expiresAt && new Date() > new Date(certDoc.expiresAt)
  const expiryDate = certDoc.expiresAt ? new Date(certDoc.expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Never'

  return (
    <div className="landing-layout" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
      <div style={{ maxWidth: '600px', width: '100%', background: 'white', padding: '3rem', borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0', textAlign: 'center' }}>
        <Image src="/nafdac-logo.png" alt="NAFDAC" width={80} height={80} style={{ margin: '0 auto 1.5rem' }} />
        
        {isExpired ? (
           <div style={{ display: 'inline-block', background: '#fef2f2', color: '#dc2626', padding: '0.4rem 1rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '1.5rem' }}>
             Expired Certificate
           </div>
        ) : (
          <div style={{ display: 'inline-block', background: '#ecfdf5', color: '#059669', padding: '0.4rem 1rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '1.5rem' }}>
            Verified Authentic
          </div>
        )}

        <h1 style={{ fontSize: '2rem', color: '#0f172a', marginBottom: '2rem' }}>Training Certificate</h1>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', textAlign: 'left', background: '#f8fafc', padding: '2rem', borderRadius: '12px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Issued To</span>
            <p style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0.25rem 0 0' }}>{userName}</p>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Course Completed</span>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#334155', margin: '0.25rem 0 0' }}>{courseTitle}</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem' }}>
            <div>
              <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Issue Date</span>
              <p style={{ fontWeight: 500, color: '#0f172a', margin: '0.25rem 0 0' }}>{issueDate}</p>
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Valid Until</span>
              <p style={{ fontWeight: 500, color: isExpired ? '#dc2626' : '#0f172a', margin: '0.25rem 0 0' }}>{expiryDate}</p>
            </div>
          </div>
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Certificate Number</span>
            <p style={{ fontFamily: 'monospace', fontWeight: 600, color: '#475569', margin: '0.25rem 0 0', background: '#e2e8f0', padding: '0.5rem', borderRadius: '6px', width: 'fit-content' }}>
              {certDoc.certificateNumber}
            </p>
          </div>
        </div>

        <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
          <Link href={`/verify/${encodeURIComponent(token)}`} className="button-primary" style={{ width: '100%', textDecoration: 'none', textAlign: 'center', padding: '0.75rem 1.5rem', borderRadius: '8px' }}>
            View & Print Full Certificate
          </Link>
          <Link href="/verify" style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 500, marginTop: '0.5rem' }}>Verify Another Certificate</Link>
        </div>
      </div>
    </div>
  )
}
