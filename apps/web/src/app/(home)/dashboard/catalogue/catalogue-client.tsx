'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { CourseCatalogItem } from '@/modules/courses/types'

type Props = { courses: CourseCatalogItem[] }
type CourseGroup = 'all' | 'assigned' | 'public'

export function CatalogueClient({ courses }: Props) {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<CourseGroup>('all')
  const [category, setCategory] = useState('')
  const categories = useMemo(() => Array.from(new Set(courses.map((course) => course.category || 'General'))).sort(), [courses])
  const visibleCourses = useMemo(() => courses.filter((course) => {
    const text = `${course.title} ${course.code} ${course.summary}`.toLowerCase()
    const groupMatch = group === 'all' || (group === 'assigned' ? course.isAssigned : course.visibility === 'PUBLIC' && !course.isAssigned)
    return groupMatch && (!category || (course.category || 'General') === category) && text.includes(query.toLowerCase().trim())
  }), [courses, group, category, query])

  const groups: { id: CourseGroup; label: string; count: number }[] = [
    { id: 'all', label: 'All available', count: courses.length },
    { id: 'assigned', label: 'Assigned to me', count: courses.filter((course) => course.isAssigned).length },
    { id: 'public', label: 'Public courses', count: courses.filter((course) => course.visibility === 'PUBLIC' && !course.isAssigned).length },
  ]

  return (
    <section className="catalogue-content" aria-label="Course catalogue">
      <div className="catalogue-controls">
        <label className="catalogue-search">
          <span className="sr-only">Search courses</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by course name or code" />
        </label>
        <label className="catalogue-category">
          <span className="sr-only">Filter by category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      </div>

      <nav className="catalogue-tabs" aria-label="Course audience">
        {groups.map((item) => (
          <button key={item.id} type="button" aria-pressed={group === item.id} onClick={() => setGroup(item.id)}>
            {item.label}<span>{item.count}</span>
          </button>
        ))}
      </nav>

      {visibleCourses.length === 0 ? (
        <div className="catalogue-empty" role="status">
          <h2>{courses.length === 0 ? 'No courses are available yet' : 'No courses match these filters'}</h2>
          <p>{courses.length === 0 ? 'When a course is published for everyone or assigned to you, it will appear here.' : 'Try another search or clear the category filter.'}</p>
          {(query || category || group !== 'all') && <button type="button" onClick={() => { setQuery(''); setCategory(''); setGroup('all') }}>Clear filters</button>}
        </div>
      ) : (
        <div className="catalogue-grid">
          {visibleCourses.map((course) => (
            <Link key={course.id} href={`/courses/${encodeURIComponent(course.code)}`} className="catalogue-card">
              <div className="catalogue-card-meta">
                <span className="catalogue-code">{course.code}</span>
                <span>{course.isAssigned ? `Assigned · ${course.assignmentLabel}` : 'Public course'}</span>
              </div>
              <h2>{course.title}</h2>
              <p className="catalogue-card-summary">{course.summary || 'Course materials and assessments.'}</p>
              <div className="catalogue-card-footer">
                <span>{course.category || 'General'} · {course.moduleCount} modules · {course.durationLabel}</span>
                <strong>{course.statusLabel} →</strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
