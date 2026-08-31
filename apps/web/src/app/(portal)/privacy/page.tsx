export default function PrivacyPage() {
  return (
    <div className="subpage-shell" style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <header className="feature-panel" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #0d83c2 100%)', color: '#ffffff', borderRadius: '16px', padding: '2rem', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: '#ffffff' }}>Privacy Policy</h1>
        <p style={{ color: '#e2e8f0', margin: 0 }}>Data Protection & Training Records Governance</p>
      </header>

      <div className="feature-panel" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', color: '#475569', lineHeight: 1.6 }}>
        <p>
          The National Agency for Food and Drug Administration and Control (NAFDAC) QMS Academy processes user information and training activity strictly for professional competence records, quality audit compliance, and regulatory certification.
        </p>
        <p style={{ marginTop: '1rem' }}>
          All assessment logs, completion timestamps, and certification credentials are maintained in accordance with national quality management standards and agency information security guidelines.
        </p>
      </div>
    </div>
  )
}
