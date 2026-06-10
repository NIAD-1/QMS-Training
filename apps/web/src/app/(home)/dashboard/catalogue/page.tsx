import Link from 'next/link'

import { requireUser } from '@/modules/auth/authorization'
import { getPublicCatalogue } from '@/modules/courses/repository'
import { CatalogueClient } from './catalogue-client'

export default async function CataloguePage() {
  await requireUser()
  const categories = await getPublicCatalogue()

  const totalCourses = categories.reduce((sum, cat) => sum + cat.courses.length, 0)

  return (
    <div className="subpage-shell">
      <header className="subpage-header">
        <Link href="/dashboard" className="subpage-back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" /></svg>
          Home
        </Link>
        <div>
          <p className="eyebrow">Course Library</p>
          <h2>Browse Catalogue</h2>
        </div>
        <p className="header-copy">
          Explore {totalCourses} published course{totalCourses !== 1 ? 's' : ''} across {categories.length} categor{categories.length !== 1 ? 'ies' : 'y'}.
        </p>
      </header>

      {categories.length === 0 ? (
        <section className="feature-panel empty-state-panel">
          <p className="panel-label empty-state-label">Empty</p>
          <h3>No courses published</h3>
          <p className="panel-copy empty-state-copy">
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
