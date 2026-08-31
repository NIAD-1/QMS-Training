export default function AccessibilityPage() {
  return (
    <div className="subpage-shell" style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <header className="feature-panel" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #0d83c2 100%)', color: '#ffffff', borderRadius: '16px', padding: '2rem', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: '#ffffff' }}>Accessibility Statement</h1>
        <p style={{ color: '#e2e8f0', margin: 0 }}>Commitment to Inclusive Digital Learning</p>
      </header>

      <div className="feature-panel" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', color: '#475569', lineHeight: 1.6 }}>
        <p>
          NAFDAC is committed to ensuring that the QMS Academy platform is accessible to all personnel, including individuals with disabilities. We strive to adhere to WCAG 2.1 Level AA accessibility standards.
        </p>
        <p style={{ marginTop: '1rem' }}>
          If you encounter any accessibility barriers while using this platform, please reach out to our team at <a href="mailto:qms.office@nafdac.gov.ng" style={{ color: '#059669', fontWeight: 600 }}>qms.office@nafdac.gov.ng</a>.
        </p>
      </div>
    </div>
  )
}
