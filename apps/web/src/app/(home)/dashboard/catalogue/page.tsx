import Link from 'next/link'

import { requireUser } from '@/modules/auth/authorization'
import { getCourseCatalog } from '@/modules/courses/repository'
import { CatalogueClient } from './catalogue-client'

export default async function CataloguePage() {
  const user = await requireUser()
  const courses = await getCourseCatalog(user.id)

  return (
    <main className="catalogue-page">
      <Link href="/dashboard" className="catalogue-back">← Dashboard</Link>
      <header className="catalogue-heading">
        <p className="catalogue-eyebrow">NAFDAC QMS Academy</p>
        <h1>Courses available to you</h1>
        <p>Your assigned courses, including private assignments, and published public courses appear here. Private courses assigned to other people stay hidden.</p>
      </header>
      <CatalogueClient courses={courses} />
    </main>
  )
}
