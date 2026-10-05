import { Suspense } from 'react'
import Image from 'next/image'
import { redirect } from 'next/navigation'

import { SignInCard } from '@/components/sign-in-card'
import { getCurrentUser } from '@/modules/auth/session'

export default async function LoginPage() {
  const user = await getCurrentUser()

  if (user) {
    redirect('/dashboard')
  }

  return (
    <main style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100%',
      padding: '2rem 1rem',
      backgroundColor: '#f4f6f8',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.1fr 1fr',
        maxWidth: '1020px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '24px',
        boxShadow: '0 20px 50px rgba(15, 81, 50, 0.08), 0 2px 10px rgba(0, 0, 0, 0.03)',
        overflow: 'hidden',
        minHeight: '620px'
      }} className="login-split-container">
        
        {/* Left Green Panel */}
        <div style={{
          backgroundColor: '#ebf7ee',
          padding: '3.5rem 3rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative'
        }} className="login-left-panel">
          <div>
            <h1 style={{
              fontSize: '2.3rem',
              fontWeight: 800,
              color: '#0f5132',
              lineHeight: 1.25,
              marginBottom: '1.5rem',
              letterSpacing: '-0.02em'
            }}>
              Stay on Top of QMS Compliance
            </h1>
            <p style={{
              fontSize: '0.95rem',
              color: '#40566d',
              lineHeight: 1.6,
              marginBottom: '2rem'
            }}>
              National Agency for Food and Drug Administration and Control (NAFDAC) implements Quality Management System (QMS) in accordance with international standards to manage the quality of its processes, regulatory products, and services.
            </p>
          </div>

          {/* Compliance Card Widget */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '1.5rem',
            boxShadow: '0 10px 30px rgba(15, 81, 50, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            border: '1px solid #d9efe5'
          }}>
            <div style={{
              backgroundColor: '#f8fafc',
              borderRadius: '12px',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              borderLeft: '4px solid #0f6c4e'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: '#f7efcd',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#854d0e'
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="6" />
                  <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                </svg>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500, display: 'block' }}>
                  Average Compliance Score
                </span>
                <strong style={{ fontSize: '1.4rem', color: '#0f5132', fontWeight: 800 }}>
                  80%
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                overflow: 'hidden',
                backgroundColor: '#d9efe5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid #0f6c4e',
                flexShrink: 0
              }}>
                <Image src="/nafdac-logo.png" alt="NAFDAC Officer" width={42} height={42} priority />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e293b' }}>
                    QMS Appraisal Status
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f6c4e' }}>
                    100% Progress
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: '100%', height: '100%', backgroundColor: '#0f6c4e', borderRadius: '4px' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right White Form Panel */}
        <div style={{
          padding: '3.5rem 3rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{ width: '100%', maxWidth: '380px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem', textAlign: 'center' }}>
              <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={80} height={80} priority />
              <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f5132', lineHeight: 1.3, margin: 0 }}>
                Login to NAFDAC QMS Training Platform
              </h2>
            </div>
            <Suspense fallback={<div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Loading sign-in...</div>}>
              <SignInCard />
            </Suspense>
          </div>
        </div>

      </div>

      <style>{`
        @media (max-width: 868px) {
          .login-split-container {
            grid-template-columns: 1fr !important;
          }
          .login-left-panel {
            display: none !important;
          }
        }
      `}</style>
    </main>
  )
}
