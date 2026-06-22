export default function PortalLoading() {
  return (
    <div className="page-stack">
      <header className="portal-header" style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
        <div>
          <div style={{ width: '8rem', height: '0.75rem', borderRadius: '6px', background: 'var(--line-soft)' }} />
          <div style={{ width: '16rem', height: '2rem', borderRadius: '8px', background: 'var(--line-soft)', marginTop: '0.8rem' }} />
        </div>
        <div style={{ width: '28rem', height: '1rem', borderRadius: '6px', background: 'var(--line-soft)' }} />
      </header>

      <section className="stats-grid" style={{ animation: 'pulse 1.5s ease-in-out infinite', animationDelay: '150ms' }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="stat-card">
            <div style={{ width: '6rem', height: '1.6rem', borderRadius: '999px', background: 'var(--line-soft)' }} />
            <div style={{ width: '4rem', height: '2.4rem', borderRadius: '8px', background: 'var(--line-soft)' }} />
            <div style={{ width: '10rem', height: '0.75rem', borderRadius: '6px', background: 'var(--line-soft)' }} />
          </div>
        ))}
      </section>
    </div>
  )
}
