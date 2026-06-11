'use client'

import { useState, useEffect, useRef } from 'react'
import { getStorage, ref, getDownloadURL } from 'firebase/storage'
import { app } from '@/lib/firebase'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/esm/Page/AnnotationLayer.css'
import 'react-pdf/dist/esm/Page/TextLayer.css'

// Set up the PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

type Props = {
  slideDeckUrl: string
  title: string
}

export function PptxViewerClient({ slideDeckUrl, title }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [viewerUrl, setViewerUrl] = useState<string | null>(null)
  const [isPdfFile, setIsPdfFile] = useState(false)
  const [iframeError, setIframeError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [numPages, setNumPages] = useState<number | null>(null)
  const [pageWidth, setPageWidth] = useState(800)

  useEffect(() => {
    if (!containerRef.current) return

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        if (entry.contentRect.width > 0) {
          setPageWidth(entry.contentRect.width)
        }
      }
    })

    resizeObserver.observe(containerRef.current)
    return () => resizeObserver.disconnect()
  }, [])

  useEffect(() => {
    async function resolveUrl() {
      try {
        let directUrl = slideDeckUrl

        if (slideDeckUrl.startsWith('gs://')) {
          const storage = getStorage(app)
          const fileRef = ref(storage, slideDeckUrl)
          directUrl = await getDownloadURL(fileRef)
        }

        const isPdf = directUrl.toLowerCase().split('?')[0].endsWith('.pdf')
        setIsPdfFile(isPdf)
        
        if (isPdf) {
          setViewerUrl(directUrl)
        } else {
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

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages)
  }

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
    <div ref={containerRef} style={{ width: '100%' }}>
      {viewerUrl && isPdfFile && !iframeError && (
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          width: '100%',
          background: 'transparent',
          padding: 0,
          margin: 0
        }}>
          <Document 
            file={viewerUrl} 
            onLoadSuccess={onDocumentLoadSuccess}
            loading={<p style={{ color: '#64748b', padding: '2rem' }}>Loading presentation sections...</p>}
            error={<p style={{ color: '#ef4444', padding: '2rem' }}>Failed to load presentation sections.</p>}
            onLoadError={() => setIframeError(true)}
          >
            {Array.from(new Array(numPages || 0), (el, index) => (
              <div key={`page_${index + 1}`} style={{ 
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                background: '#fff',
                borderBottom: '2px solid #f1f5f9'
              }}>
                <Page 
                  pageNumber={index + 1} 
                  renderTextLayer={false} 
                  renderAnnotationLayer={false}
                  width={pageWidth} 
                />
              </div>
            ))}
          </Document>
        </div>
      )}

      {viewerUrl && !isPdfFile && !iframeError && (
        <iframe
          className="modern-media-frame"
          src={viewerUrl}
          allowFullScreen
          style={{ width: '100%', height: 'calc(100vh - 220px)', minHeight: '720px', border: 'none', borderRadius: '12px', aspectRatio: 'unset', marginBottom: 0 }}
          onError={() => setIframeError(true)}
        />
      )}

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
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="3" y1="9" x2="21" y2="9"></line>
              <line x1="9" y1="21" x2="9" y2="9"></line>
            </svg>
            <div>
              <p style={{ fontWeight: 700, color: '#0c4a6e', margin: 0, fontSize: '1rem' }}>{title}</p>
              <p style={{ color: '#0369a1', margin: 0, fontSize: '0.85rem' }}>
                Presentation File
              </p>
            </div>
          </div>

          <p style={{ color: '#64748b', fontSize: '0.9rem', textAlign: 'center', margin: 0 }}>
            The presentation couldn&apos;t be rendered natively in your browser.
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
