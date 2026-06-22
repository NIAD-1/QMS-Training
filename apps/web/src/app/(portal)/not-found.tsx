import Link from 'next/link'

export default function PortalNotFound() {
  return (
    <div className="page-stack">
      <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
        <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>Not Found</p>
        <h3>Page not found</h3>
        <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
          The page you are looking for does not exist or has been moved.
        </p>
        <div style={{ marginTop: '1.5rem' }}>
          <Link href="/dashboard" className="button-primary">
            Return to dashboard
          </Link>
        </div>
      </section>
    </div>
  )
}
