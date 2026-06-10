import Image from 'next/image'
import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="landing-shell landing-shell-simple">
      <section className="landing-hero">
        <div>
          <Image src="/nafdac-logo.png" alt="NAFDAC Logo" width={72} height={72} priority className="landing-logo" />
          <p className="eyebrow">NAFDAC Quality Management</p>
          <h1>Quality Management System Learning System</h1>
          <p className="hero-copy">
            Centralized training delivery, progress tracking, live learning sessions, assessment, and certification across NAFDAC departments.
          </p>
        </div>

        <div className="hero-actions">
          <Link href="/login" className="primary-link">
            Sign in to platform
          </Link>
        </div>
      </section>
    </main>
  )
}
