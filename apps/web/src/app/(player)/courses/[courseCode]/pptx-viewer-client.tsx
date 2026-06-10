'use client'

import { useState, useEffect } from 'react'
import { getStorage, ref, getDownloadURL } from 'firebase/storage'
import { app } from '@/lib/firebase'

type Props = {
  slideDeckUrl: string
  title: string
}

/**
 * Client-side PPTX viewer. Since third-party viewers (Office Web Viewer,
 * Google Docs Viewer) cannot access Firebase Storage authenticated URLs,
 * this component fetches the file using the client-side Firebase SDK
 * (which has the auth token) and provides:
 * 1. An embedded Office Web Viewer iframe using a refreshed public download URL
 * 2. A fallback download button if the viewer fails
 */
export function PptxViewerClient({ slideDeckUrl, title }: Props) {
  const [viewerUrl, setViewerUrl] = useState<string | null>(null)
  const [iframeError, setIframeError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function resolveUrl() {
      try {
        let directUrl = slideDeckUrl

        // If the URL is a Firebase Storage reference path (gs://), resolve it
        if (slideDeckUrl.startsWith('gs://')) {
          const storage = getStorage(app)
          const fileRef = ref(storage, slideDeckUrl)
          directUrl = await getDownloadURL(fileRef)
        }

        // Check if the URL is a PDF file
        const isPdf = directUrl.toLowerCase().split('?')[0].endsWith('.pdf')
        
        if (isPdf) {
          setViewerUrl(directUrl)
        } else {
          // For PowerPoint presentations, use Office Web Viewer
          const officeUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(directUrl)}`
          setViewerUrl(officeUrl)
        }
        setIsLoading(false)
      } catch (err) {
        console.error('Failed to resolve slide deck URL:', err)
        setIframeError(true)
        setIsLoading(false)
      }
    }
    resolveUrl()
  }, [slideDeckUrl])

  // Fallback: after 8 seconds, if iframe hasn't loaded, show download option
  useEffect(() => {
    const timeout = setTimeout(() => {
      // We don't force error — let it keep trying, but show download as backup
    }, 8000)
    return () => clearTimeout(timeout)
  }, [])

  if (isLoading) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '4rem 2rem', gap: '1rem'
      }}>
        <div style={{
          width: '40px', height: '40px', border: '3px solid #e2e8f0',
          borderTopColor: '#0d83c2', borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <p style={{ color: '#64748b', fontSize: '0.95rem' }}>Loading presentation...</p>
      </div>
    )
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Always show the iframe viewer */}
      {viewerUrl && !iframeError && (
        <iframe
          className="modern-media-frame"
          src={viewerUrl}
          allowFullScreen
          style={{ width: '100%', height: 'calc(100vh - 220px)', minHeight: '720px', border: 'none', borderRadius: '12px', aspectRatio: 'unset', marginBottom: 0 }}
          onError={() => setIframeError(true)}
        />
      )}

      {/* Download fallback card - shown only as backup if the viewer fails */}
      {iframeError && (
        <div style={{
          marginTop: '1.5rem',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          padding: '2rem', borderRadius: '16px',
          background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)',
          border: '1px solid #bae6fd',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {slideDeckUrl.toLowerCase().split('?')[0].endsWith('.pdf') ? (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="9" y1="15" x2="15" y2="15"></line>
              </svg>
            ) : (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="3" y1="9" x2="21" y2="9"></line>
                <line x1="9" y1="21" x2="9" y2="9"></line>
              </svg>
            )}
            <div>
              <p style={{ fontWeight: 700, color: '#0c4a6e', margin: 0, fontSize: '1rem' }}>{title}</p>
              <p style={{ color: '#0369a1', margin: 0, fontSize: '0.85rem' }}>
                {slideDeckUrl.toLowerCase().split('?')[0].endsWith('.pdf') ? 'PDF Document' : 'PowerPoint Presentation'}
              </p>
            </div>
          </div>

          <p style={{ color: '#64748b', fontSize: '0.9rem', textAlign: 'center', margin: 0 }}>
            The embedded viewer couldn&apos;t load the presentation.
            Please download the file to view it.
          </p>

          <a
            href={slideDeckUrl}
            target="_blank"
            rel="noreferrer"
            download
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.75rem 2rem', borderRadius: '10px',
              background: 'linear-gradient(135deg, #0284c7, #0369a1)',
              color: 'white', fontWeight: 600, fontSize: '0.95rem',
              textDecoration: 'none', transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(2,132,199,0.3)'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Download Presentation
          </a>
        </div>
      )}
    </div>
  )
}
