import Link from 'next/link'

import { requireUser } from '@/modules/auth/authorization'
import { getPublicCatalogue } from '@/modules/courses/repository'
import { CatalogueClient } from './catalogue-client'

export default async function CataloguePage() {
  await requireUser()
  const categories = await getPublicCatalogue()

  const totalCourses = categories.reduce((sum, cat) => sum + cat.courses.length, 0)

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.5rem 1.25rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <header style={{ marginBottom: '2rem' }}>
        <Link 
          href="/dashboard" 
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#0f5132', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', marginBottom: '1rem' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Back to Executive Dashboard
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <span style={{ backgroundColor: '#eaf5ee', color: '#0f5132', fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            NAFDAC QMS Course Library
          </span>
          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            Official Training Curriculum
          </span>
        </div>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem', letterSpacing: '-0.02em' }}>
          Browse Course Catalogue
        </h1>
        <p style={{ margin: 0, fontSize: '0.95rem', color: '#64748b', maxWidth: '44rem', lineHeight: 1.5 }}>
          Explore {totalCourses} published quality and compliance course{totalCourses !== 1 ? 's' : ''} across {categories.length} curriculum categor{categories.length !== 1 ? 'ies' : 'y'}. Complete self-paced modules to earn official NAFDAC certification.
        </p>
      </header>

      {categories.length === 0 ? (
        <section style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: '#f8fafc', borderRadius: '14px', border: '1px dashed #cbd5e1' }}>
          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Empty Library</p>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0.5rem 0' }}>No courses published</h3>
          <p style={{ color: '#64748b', maxWidth: '32rem', margin: '0 auto', fontSize: '0.92rem' }}>
            There are no published courses available at this time. Check back later or contact your training administrator.
          </p>
        </section>
      ) : (
        <div className="catalogue-body">
          <CatalogueClient categories={categories} totalCourses={totalCourses} />
        </div>
      )}
    </div>
  )
}
