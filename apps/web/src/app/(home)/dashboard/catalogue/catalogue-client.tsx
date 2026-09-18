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
      <div className="catalogue-filters" style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="search-bar" style={{ position: 'relative', maxWidth: '440px' }}>
          <label htmlFor="course-search" className="sr-only">Search courses</label>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{ position: 'absolute', left: '14px', top: '12px' }} aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input 
            id="course-search"
            type="text" 
            placeholder="Search courses by title, code or keyword..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search courses by title, code, or keyword"
            style={{ 
              width: '100%', 
              padding: '0.75rem 1rem 0.75rem 2.75rem', 
              borderRadius: '10px', 
              border: '1px solid #cbd5e1', 
              fontSize: '0.92rem',
              backgroundColor: '#ffffff',
              outline: 'none',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
          />
        </div>

        <nav className="catalogue-nav" aria-label="Course categories" role="tablist" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <button 
            onClick={() => setActiveCategory(null)}
            role="tab"
            aria-selected={!activeCategory}
            id="tab-all-categories"
            aria-controls="course-grid"
            tabIndex={0}
            style={{ 
              background: !activeCategory ? '#0f5132' : '#ffffff', 
              color: !activeCategory ? '#ffffff' : '#475569', 
              border: !activeCategory ? '1px solid #0f5132' : '1px solid #cbd5e1', 
              padding: '0.55rem 1.1rem', 
              borderRadius: '8px', 
              cursor: 'pointer', 
              fontWeight: 700,
              fontSize: '0.88rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: !activeCategory ? '0 2px 6px rgba(15, 81, 50, 0.2)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            All Categories <span style={{ backgroundColor: !activeCategory ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: !activeCategory ? '#ffffff' : '#334155', padding: '0.1rem 0.45rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 800 }}>{totalCourses}</span>
          </button>
          
          {categories.map((cat) => {
            const isActive = activeCategory === cat.name
            return (
              <button 
                key={cat.name} 
                onClick={() => setActiveCategory(cat.name)}
                role="tab"
                aria-selected={isActive}
                id={`tab-${cat.name.toLowerCase().replace(/\s+/g, '-')}`}
                aria-controls="course-grid"
                tabIndex={0}
                style={{ 
                  background: isActive ? '#0f5132' : '#ffffff', 
                  color: isActive ? '#ffffff' : '#475569', 
                  border: isActive ? '1px solid #0f5132' : '1px solid #cbd5e1', 
                  padding: '0.55rem 1.1rem', 
                  borderRadius: '8px', 
                  cursor: 'pointer', 
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: isActive ? '0 2px 6px rgba(15, 81, 50, 0.2)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {cat.name} <span style={{ backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: isActive ? '#ffffff' : '#334155', padding: '0.1rem 0.45rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 800 }}>{cat.courses.length}</span>
              </button>
            )
          })}
        </nav>
        
        <div aria-live="polite" className="sr-only">
          {filteredCourses.length} courses found
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }} role="status">
          <p style={{ color: '#64748b', fontSize: '1.05rem', margin: '0 0 1rem' }}>No courses match your current search or category filter.</p>
          <button 
            onClick={() => { setSearchQuery(''); setActiveCategory(null); }} 
            style={{ padding: '0.5rem 1.25rem', background: '#0f5132', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem' }}
            aria-label="Clear all filters and show all courses"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div 
          id="course-grid"
          className="catalogue-grid" 
          role="tabpanel"
          aria-labelledby={!activeCategory ? 'tab-all-categories' : `tab-${activeCategory.toLowerCase().replace(/\s+/g, '-')}`}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}
        >
          {filteredCourses.map((course) => (
            <Link 
              key={course.id} 
              href={`/courses/${encodeURIComponent(course.code)}`} 
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                textDecoration: 'none', 
                color: 'inherit', 
                padding: '1.5rem',
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              aria-label={`View ${course.title} course`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f5132', background: '#eaf5ee', padding: '0.2rem 0.55rem', borderRadius: '4px', letterSpacing: '0.04em' }}>
                  {course.code}
                </span>
                {course.categoryName && (
                  <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                    {course.categoryName}
                  </span>
                )}
              </div>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>
                {course.title}
              </h3>
              <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.88rem', color: '#64748b', flex: 1, lineHeight: 1.5 }}>
                {course.summary}
              </p>
              
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: '1rem', marginTop: 'auto' }}>
                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <span>{course.moduleCount} modules</span>
                  <span>•</span>
                  <span>{course.lessonCount} lessons</span>
                  <span>•</span>
                  <span>{course.durationLabel}</span>
                </div>
              </div>

              <div style={{ marginTop: '1rem', padding: '0.65rem 1rem', borderRadius: '8px', backgroundColor: '#eaf5ee', color: '#0f5132', fontWeight: 800, fontSize: '0.88rem', textAlign: 'center' }}>
                View Course Curriculum →
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
