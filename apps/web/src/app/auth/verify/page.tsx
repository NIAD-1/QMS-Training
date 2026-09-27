'use client'

import { Suspense, useEffect, useState, useTransition } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { verifyMagicLinkAction } from '@/modules/auth/actions'

function VerifyMagicLinkContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying')
  const [message, setMessage] = useState('Verifying your login link...')

  useEffect(() => {
    const token = searchParams.get('token')
    const email = searchParams.get('email')
    const reset = searchParams.get('reset')

    if (!token || !email) {
      setStatus('error')
      setMessage('Invalid or missing verification parameters.')
      return
    }

    // Auto-submit the form
    startTransition(async () => {
      const formData = new FormData()
      formData.set('token', token)
      if (reset) formData.set('reset', reset)
      
      const result = await verifyMagicLinkAction(formData)
      
      if (result.success) {
        setStatus('success')
        setMessage(result.message || 'Login successful! Redirecting...')
        
        // Redirect after short delay
        setTimeout(() => {
          router.push(result.redirectUrl || '/dashboard')
        }, 1500)
      } else {
        setStatus('error')
        setMessage(result.error || 'Failed to verify login link.')
      }
    })
  }, [searchParams, router])

  return (
    <div className="login-card" style={{ maxWidth: '480px', textAlign: 'center' }}>
      <div style={{ marginBottom: '2rem' }}>
        {status === 'verifying' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔐</div>
            <h3 style={{ marginBottom: '0.5rem' }}>Verifying Your Identity</h3>
            <p style={{ color: '#6B7280' }}>{message}</p>
            
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center' }}>
              <div 
                className="spinner"
                style={{ 
                  width: '40px', 
                  height: '40px', 
                  border: '4px solid rgba(0, 123, 255, 0.2)', 
                  borderTopColor: '#007bff', 
                  borderRadius: '50%', 
                  animation: 'spin 1s linear infinite' 
                }}
              ></div>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
            <h3 style={{ marginBottom: '0.5rem', color: '#065F46' }}>Login Successful!</h3>
            <p style={{ color: '#6B7280' }}>{message}</p>
            
            <div style={{ marginTop: '2rem' }}>
              <div 
                style={{ 
                  width: '40px', 
                  height: '40px', 
                  margin: '0 auto',
                  border: '4px solid #D1FAE5', 
                  borderTopColor: '#065F46', 
                  borderRadius: '50%', 
                  animation: 'spin 1s linear infinite' 
                }}
              ></div>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
            <h3 style={{ marginBottom: '0.5rem', color: '#991B1B' }}>Verification Failed</h3>
            <p style={{ color: '#6B7280', marginBottom: '1.5rem' }}>{message}</p>
            
            <button
              onClick={() => router.push('/login')}
              className="button-primary"
              style={{ padding: '0.75rem 1.5rem' }}
            >
              ← Back to Login
            </button>
          </>
        )}
      </div>

      <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #E5E7EB', fontSize: '0.85rem', color: '#6B7280' }}>
        <p>For security reasons, login links can only be used once.</p>
        <p>If you didn't request this link, please contact your administrator.</p>
      </div>
    </div>
  )
}

export default function VerifyMagicLinkPage() {
  return (
    <main className="login-shell-simple" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div className="login-brand" style={{ marginBottom: '2rem' }}>
        <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={64} height={64} priority />
        <p className="eyebrow" style={{ marginBottom: 0 }}>NAFDAC Quality Management</p>
      </div>

      <Suspense fallback={
        <div className="login-card" style={{ maxWidth: '480px', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔐</div>
          <h3>Verifying Link...</h3>
        </div>
      }>
        <VerifyMagicLinkContent />
      </Suspense>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </main>
  )
}
