import Link from 'next/link'
import Image from 'next/image'

export default function GlobalNotFound() {
  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      backgroundColor: '#f4f6f8',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        maxWidth: '520px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        padding: '3rem 2.5rem',
        textAlign: 'center',
        boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        border: '1px solid #e2e8f0'
      }}>
        <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={80} height={80} style={{ margin: '0 auto 1.5rem' }} priority />
        <span style={{
          display: 'inline-block',
          fontSize: '0.75rem',
          fontWeight: 700,
          color: '#0f5132',
          backgroundColor: '#e6f4ea',
          padding: '0.25rem 0.75rem',
          borderRadius: '9999px',
          letterSpacing: '0.05em',
          marginBottom: '1rem',
          textTransform: 'uppercase'
        }}>
          Status 404 • Resource Not Found
        </span>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f5132', marginBottom: '0.75rem', lineHeight: 1.3 }}>
          Page or Course Not Found
        </h1>
        <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          The requested page or training module could not be located on the NAFDAC QMS Academy platform.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Link
            href="/dashboard"
            style={{
              display: 'inline-block',
              padding: '0.85rem 1.5rem',
              backgroundColor: '#0f5132',
              color: '#ffffff',
              borderRadius: '8px',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '0.95rem'
            }}
          >
            Return to Academy Dashboard →
          </Link>
          <Link
            href="/dashboard/catalogue"
            style={{
              display: 'inline-block',
              padding: '0.85rem 1.5rem',
              backgroundColor: '#f1f5f9',
              color: '#334155',
              borderRadius: '8px',
              fontWeight: 600,
              textDecoration: 'none',
              fontSize: '0.95rem'
            }}
          >
            Browse Course Catalogue
          </Link>
        </div>
      </div>
    </main>
  )
}
