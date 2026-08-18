'use client'

import { useState } from 'react'
import { formatM365Url } from '@/lib/m365-urls'

type Props = {
  slideDeckUrl: string
  title: string
}

export function PptxViewerClient({ slideDeckUrl, title }: Props) {
  const [iframeError, setIframeError] = useState(false)
  const urlInfo = formatM365Url(slideDeckUrl, title)

  return (
    <div style={{ width: '100%' }}>
      {urlInfo.embedUrl && !iframeError ? (
        <div style={{ width: '100%', position: 'relative' }}>
          <iframe
            className="modern-media-frame"
            src={urlInfo.embedUrl}
            title={title}
            allowFullScreen
            style={{
              width: '100%',
              height: 'calc(100vh - 220px)',
              minHeight: '650px',
              border: 'none',
              borderRadius: '12px',
              aspectRatio: 'unset',
              marginBottom: 0,
            }}
            onError={() => setIframeError(true)}
          />
          <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', zIndex: 10 }}>
            <a
              href={urlInfo.directLink}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.8rem',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.95)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
                color: '#0284c7',
                fontWeight: 600,
                fontSize: '0.8rem',
                textDecoration: 'none',
              }}
            >
              <span>Open in SharePoint</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                <polyline points="15 3 21 3 21 9"></polyline>
                <line x1="10" y1="14" x2="21" y2="3"></line>
              </svg>
            </a>
          </div>
        </div>
      ) : (
        <div
          style={{
            marginTop: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '2.5rem 2rem',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)',
            border: '1px solid #bae6fd',
            gap: '1rem',
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="3" y1="9" x2="21" y2="9"></line>
              <line x1="9" y1="21" x2="9" y2="9"></line>
            </svg>
            <div style={{ textAlign: 'left' }}>
              <p style={{ fontWeight: 700, color: '#0c4a6e', margin: 0, fontSize: '1.05rem' }}>{title}</p>
              <p style={{ color: '#0369a1', margin: 0, fontSize: '0.85rem' }}>
                Microsoft 365 Presentation Document
              </p>
            </div>
          </div>

          <p style={{ color: '#64748b', fontSize: '0.9rem', maxWidth: '540px', margin: 0 }}>
            If in-app framing is restricted by tenant Content Security Policy, open the presentation deck directly in Microsoft SharePoint or OneDrive.
          </p>

          <a
            href={urlInfo.directLink}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 2rem',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              color: 'white',
              fontWeight: 600,
              fontSize: '0.95rem',
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(2,132,199,0.3)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
            Open in Microsoft SharePoint
          </a>
        </div>
      )}
    </div>
  )
}
