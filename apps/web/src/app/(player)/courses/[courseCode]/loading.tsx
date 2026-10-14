import React from 'react'

export default function CoursePlayerLoading() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        background: 'var(--bg-canvas, #0b1320)',
        color: 'var(--text-main, #f8fafc)',
      }}
      aria-label="Loading course player"
      role="status"
    >
      {/* Player Header Bar */}
      <header
        style={{
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.5rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(15, 23, 42, 0.95)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            className="skeleton"
            style={{ width: '90px', height: '32px', borderRadius: '8px' }}
          />
          <div style={{ width: '1px', height: '24px', background: 'rgba(255, 255, 255, 0.1)' }} />
          <div>
            <div
              className="skeleton"
              style={{ width: '220px', height: '18px', borderRadius: '4px', marginBottom: '6px' }}
            />
            <div
              className="skeleton"
              style={{ width: '120px', height: '12px', borderRadius: '4px' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            className="skeleton"
            style={{ width: '140px', height: '14px', borderRadius: '4px' }}
          />
          <div
            className="skeleton"
            style={{ width: '36px', height: '36px', borderRadius: '50%' }}
          />
        </div>
      </header>

      {/* Main Workspace (Player stage + Curriculum Sidebar) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 360px',
          flex: 1,
          height: 'calc(100vh - 64px)',
          overflow: 'hidden',
        }}
      >
        {/* Left: Player Stage & Content */}
        <div
          style={{
            overflowY: 'auto',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          {/* Video / Stage Canvas Skeleton (16:9 ratio) */}
          <div
            className="skeleton"
            style={{
              width: '100%',
              aspectRatio: '16 / 9',
              maxHeight: '520px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.04)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
            }}
          />

          {/* Player Controls Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem 0',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <div
                className="skeleton"
                style={{ width: '100px', height: '36px', borderRadius: '8px' }}
              />
              <div
                className="skeleton"
                style={{ width: '100px', height: '36px', borderRadius: '8px' }}
              />
            </div>
            <div
              className="skeleton"
              style={{ width: '150px', height: '38px', borderRadius: '8px' }}
            />
          </div>

          {/* Lesson Metadata */}
          <div>
            <div
              className="skeleton"
              style={{ width: '60%', height: '24px', borderRadius: '6px', marginBottom: '1rem' }}
            />
            <div
              className="skeleton"
              style={{ width: '100%', height: '14px', borderRadius: '4px', marginBottom: '0.5rem' }}
            />
            <div
              className="skeleton"
              style={{ width: '90%', height: '14px', borderRadius: '4px', marginBottom: '0.5rem' }}
            />
            <div
              className="skeleton"
              style={{ width: '75%', height: '14px', borderRadius: '4px' }}
            />
          </div>
        </div>

        {/* Right: Curriculum Sidebar */}
        <aside
          style={{
            borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(15, 23, 42, 0.6)',
            padding: '1.25rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div
              className="skeleton"
              style={{ width: '130px', height: '20px', borderRadius: '6px' }}
            />
            <div
              className="skeleton"
              style={{ width: '50px', height: '16px', borderRadius: '12px' }}
            />
          </div>

          {/* Module Skeleton 1 */}
          <div
            style={{
              padding: '1rem',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div
              className="skeleton"
              style={{ width: '70%', height: '16px', borderRadius: '4px' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
              <div
                className="skeleton"
                style={{ width: '100%', height: '34px', borderRadius: '6px' }}
              />
              <div
                className="skeleton"
                style={{ width: '100%', height: '34px', borderRadius: '6px' }}
              />
              <div
                className="skeleton"
                style={{ width: '100%', height: '34px', borderRadius: '6px' }}
              />
            </div>
          </div>

          {/* Module Skeleton 2 */}
          <div
            style={{
              padding: '1rem',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div
              className="skeleton"
              style={{ width: '60%', height: '16px', borderRadius: '4px' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
              <div
                className="skeleton"
                style={{ width: '100%', height: '34px', borderRadius: '6px' }}
              />
              <div
                className="skeleton"
                style={{ width: '100%', height: '34px', borderRadius: '6px' }}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
