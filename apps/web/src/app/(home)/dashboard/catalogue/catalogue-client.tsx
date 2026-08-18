'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
type CatalogueCourse = {
  id: string
  code: string
  title: string
  summary: string
  category: string | null
  moduleCount: number
  lessonCount: number
  durationLabel: string
}

type CategoryGroup = {
  name: string
  courses: CatalogueCourse[]
}

type Props = {
  categories: CategoryGroup[]
  totalCourses: number
}

export function CatalogueClient({ categories, totalCourses }: Props) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  // Flatten all courses to make filtering easier
  const allCourses = useMemo(() => {
    return categories.flatMap(cat => cat.courses.map(c => ({ ...c, categoryName: cat.name })))
  }, [categories])

  const filteredCourses = useMemo(() => {
    return allCourses.filter(course => {
      const matchesSearch = 
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        course.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (course.summary && course.summary.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchesCategory = activeCategory ? course.categoryName === activeCategory : true

      return matchesSearch && matchesCategory
    })
  }, [allCourses, searchQuery, activeCategory])

  return (
    <>
      <div className="catalogue-filters" style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="search-bar" style={{ position: 'relative', maxWidth: '400px' }}>
          <label htmlFor="course-search" className="sr-only">Search courses</label>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{ position: 'absolute', left: '12px', top: '10px' }} aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input 
            id="course-search"
            type="text" 
            placeholder="Search by title, code or keyword..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search courses by title, code, or keyword"
            style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
          />
        </div>

        <nav className="catalogue-nav" aria-label="Course categories" role="tablist" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button 
            onClick={() => setActiveCategory(null)}
            className={`catalogue-nav-pill ${!activeCategory ? 'active' : ''}`}
            role="tab"
            aria-selected={!activeCategory}
            id="tab-all-categories"
            aria-controls="course-grid"
            tabIndex={0}
            style={{ background: !activeCategory ? '#2563eb' : '#f1f5f9', color: !activeCategory ? 'white' : '#475569', border: 'none', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', fontWeight: 500 }}
          >
            All Categories <span aria-label={`${totalCourses} courses`}>{totalCourses}</span>
          </button>
          
          {categories.map((cat) => (
            <button 
              key={cat.name} 
              onClick={() => setActiveCategory(cat.name)}
              className={`catalogue-nav-pill ${activeCategory === cat.name ? 'active' : ''}`}
              role="tab"
              aria-selected={activeCategory === cat.name}
              id={`tab-${cat.name.toLowerCase().replace(/\s+/g, '-')}`}
              aria-controls="course-grid"
              tabIndex={0}
              style={{ background: activeCategory === cat.name ? '#2563eb' : '#f1f5f9', color: activeCategory === cat.name ? 'white' : '#475569', border: 'none', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', fontWeight: 500 }}
            >
              {cat.name} <span aria-label={`${cat.courses.length} courses`}>{cat.courses.length}</span>
            </button>
          ))}
        </nav>
        
        <div aria-live="polite" className="sr-only">
          {filteredCourses.length} courses found
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }} role="status">
          <p style={{ color: '#64748b', fontSize: '1.1rem' }}>No courses match your current filters.</p>
          <button 
            onClick={() => { setSearchQuery(''); setActiveCategory(null); }} 
            style={{ marginTop: '1rem', background: 'transparent', color: '#2563eb', border: 'none', cursor: 'pointer', fontWeight: 600 }}
            aria-label="Clear all filters and show all courses"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div 
          id="course-grid"
          className="catalogue-grid" 
          role="tabpanel"
          aria-labelledby={!activeCategory ? 'tab-all-categories' : `tab-${activeCategory.toLowerCase().replace(/\s+/g, '-')}`}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}
        >
          {filteredCourses.map((course) => (
            <Link 
              key={course.id} 
              href={`/courses/${encodeURIComponent(course.code)}`} 
              className="catalogue-card premium-tile-card" 
              style={{ display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'inherit', padding: '1.5rem' }}
              aria-label={`View ${course.title} course`}
            >
              <div style={{ marginBottom: '1rem' }}>
                <span className="course-code" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>{course.code}</span>
              </div>
              <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: '#0f172a' }}>{course.title}</h4>
              <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: '#64748b', flex: 1 }}>{course.summary}</p>
              <footer className="course-card-footer" style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#94a3b8', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
                <span>{course.moduleCount} module{course.moduleCount !== 1 ? 's' : ''}</span>
                <span>{course.lessonCount} lesson{course.lessonCount !== 1 ? 's' : ''}</span>
                <span>{course.durationLabel}</span>
              </footer>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
