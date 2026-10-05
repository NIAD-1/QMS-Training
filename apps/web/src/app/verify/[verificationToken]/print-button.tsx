'use client'

import { useState } from 'react'

interface PrintCertificateButtonProps {
  certNumber?: string
  courseCode?: string
  recipientName?: string
}

export function PrintCertificateButton({
  certNumber,
  courseCode,
  recipientName,
}: PrintCertificateButtonProps) {
  const [downloading, setDownloading] = useState(false)

  const handleDownloadPdf = () => {
    setDownloading(true)
    const originalTitle = document.title
    const cleanName = (recipientName || 'Learner').replace(/[^a-zA-Z0-9]/g, '_')
    const cleanCert = (certNumber || 'Certificate').replace(/[^a-zA-Z0-9]/g, '-')
    const cleanCode = courseCode ? `_${courseCode.replace(/[^a-zA-Z0-9]/g, '-')}` : ''
    document.title = `NAFDAC_Certificate_${cleanName}${cleanCode}_${cleanCert}`

    try {
      window.print()
    } finally {
      setTimeout(() => {
        document.title = originalTitle
        setDownloading(false)
      }, 2500)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
      {/* Primary Download PDF Button */}
      <button
        type="button"
        onClick={handleDownloadPdf}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.55rem 1.25rem',
          borderRadius: '30px',
          fontSize: '0.85rem',
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(5, 150, 105, 0.25)',
          background: '#059669',
          color: 'white',
          border: 'none',
          transition: 'all 0.2s ease',
        }}
        title="Download and save your official Certificate as an A4 Landscape PDF"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        {downloading ? 'Preparing Document...' : 'Download Certificate (PDF)'}
      </button>

      {/* Secondary Print Button */}
      <button
        type="button"
        onClick={handlePrint}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.55rem 1.15rem',
          borderRadius: '30px',
          fontSize: '0.85rem',
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(13, 131, 194, 0.15)',
          background: '#f0f9ff',
          color: '#0284c7',
          border: '1px solid #bae6fd',
          transition: 'all 0.2s ease',
        }}
        title="Send directly to a connected printer"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
        Print Certificate
      </button>
    </div>
  )
}
