export default function HelpPage() {
  return (
    <div className="subpage-shell" style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <header className="feature-panel" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #0d83c2 100%)', color: '#ffffff', borderRadius: '16px', padding: '2rem', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: '#ffffff' }}>Help & Support</h1>
        <p style={{ color: '#e2e8f0', margin: 0 }}>NAFDAC Quality Management System (QMS) Academy Support</p>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="feature-panel" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <h2 style={{ fontSize: '1.2rem', color: '#0f172a', marginBottom: '0.75rem' }}>Technical Support & Inquiries</h2>
          <p style={{ color: '#475569', lineHeight: 1.6 }}>
            For assistance with course assignments, login credentials, or certificate verification, please contact the Quality Management Directorate support desk at <a href="mailto:qms.office@nafdac.gov.ng" style={{ color: '#059669', fontWeight: 600 }}>qms.office@nafdac.gov.ng</a>.
          </p>
        </div>

        <div className="feature-panel" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <h2 style={{ fontSize: '1.2rem', color: '#0f172a', marginBottom: '0.75rem' }}>Frequently Asked Questions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: '#475569' }}>
            <div>
              <strong>How do I unlock the next module?</strong>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>You must complete all lessons in the current module and score a passing grade on the module quiz.</p>
            </div>
            <div>
              <strong>Where do I find my certificate?</strong>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Once you pass the final post-test assessment (70% or higher), your certificate is automatically generated in the Certificates tab.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
