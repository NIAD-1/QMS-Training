import React from 'react'

interface SkeletonProps {
  className?: string
  variant?: 'text' | 'title' | 'avatar' | 'card' | 'button' | 'input' | 'circle' | 'rect'
  width?: string
  height?: string
}

export function Skeleton({ 
  className = '', 
  variant = 'text',
  width,
  height 
}: SkeletonProps) {
  const baseClasses = 'skeleton'
  
  let variantClasses = ''
  switch (variant) {
    case 'text':
      variantClasses = 'skeleton-text'
      break
    case 'title':
      variantClasses = 'skeleton-title'
      break
    case 'avatar':
    case 'circle':
      variantClasses = 'skeleton-avatar'
      break
    case 'card':
      variantClasses = 'skeleton-card'
      break
    case 'button':
      variantClasses = 'skeleton-button'
      break
    case 'input':
      variantClasses = 'skeleton-input'
      break
    case 'rect':
    default:
      variantClasses = ''
  }

  const style: React.CSSProperties = {}
  if (width) style.width = width
  if (height) style.height = height

  return (
    <div 
      className={`${baseClasses} ${variantClasses} ${className}`}
      style={style}
      aria-hidden="true"
      role="status"
    />
  )
}

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

export function Spinner({ 
  size = 'md', 
  className = '',
  label = 'Loading...'
}: SpinnerProps) {
  const sizeClasses = {
    sm: 'spinner-sm',
    md: '',
    lg: 'spinner-lg'
  }

  return (
    <div className="flex flex-col items-center justify-center gap-2" role="status">
      <div 
        className={`spinner ${sizeClasses[size]} ${className}`}
        aria-label={label}
      />
      {label && (
        <span className="sr-only">{label}</span>
      )}
    </div>
  )
}

interface LoadingCardProps {
  lines?: number
  showImage?: boolean
  showFooter?: boolean
}

export function LoadingCard({ 
  lines = 3, 
  showImage = true,
  showFooter = false 
}: LoadingCardProps) {
  return (
    <div className="course-card p-4" aria-label="Loading course content">
      {showImage && (
        <Skeleton variant="rect" className="w-full h-32 mb-4" />
      )}
      
      <Skeleton variant="title" className="mb-2" />
      
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} variant="text" className={`mb-2 ${i === lines - 1 ? 'w-2/3' : ''}`} />
      ))}
      
      {showFooter && (
        <div className="mt-4 flex items-center gap-2">
          <Skeleton variant="avatar" width="2rem" height="2rem" />
          <Skeleton variant="text" className="flex-1" />
        </div>
      )}
    </div>
  )
}

interface LoadingTableProps {
  rows?: number
  columns?: number
}

export function LoadingTable({ 
  rows = 5, 
  columns = 4 
}: LoadingTableProps) {
  return (
    <div className="table-card p-4" aria-label="Loading table data">
      {/* Header row */}
      <div className="flex gap-4 mb-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} variant="text" className="flex-1 h-6" />
        ))}
      </div>
      
      {/* Data rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-4 mb-3">
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton 
              key={colIndex} 
              variant="text" 
              className="flex-1" 
            />
          ))}
        </div>
      ))}
    </div>
  )
}

interface LoadingDashboardProps {
  showStats?: boolean
  showCourses?: boolean
}

export function LoadingDashboard({ 
  showStats = true,
  showCourses = true 
}: LoadingDashboardProps) {
  return (
    <div className="portal-main" aria-label="Loading dashboard">
      {showStats && (
        <div className="stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card p-4">
              <Skeleton variant="text" className="mb-2" />
              <Skeleton variant="title" className="h-8" />
            </div>
          ))}
        </div>
      )}
      
      {showCourses && (
        <div className="course-grid mt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <LoadingCard key={i} lines={2} showImage={true} />
          ))}
        </div>
      )}
    </div>
  )
}
