'use client'

export default function PortalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-stack">
      <section className="feature-panel" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
        <p className="panel-label" style={{ margin: '0 auto', width: 'fit-content' }}>Error</p>
        <h3>Something went wrong</h3>
        <p className="panel-copy" style={{ maxWidth: '32rem', margin: '0 auto' }}>
          {error.message || 'An unexpected error occurred while loading this page. Please try again.'}
        </p>
        <div style={{ marginTop: '1.5rem' }}>
          <button type="button" onClick={reset} className="button-primary">
            Try again
          </button>
        </div>
      </section>
    </div>
  )
}
