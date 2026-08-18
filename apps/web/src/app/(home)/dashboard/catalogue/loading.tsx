import { LoadingDashboard } from '@/components/loading-skeletons'

export default function CatalogueLoading() {
  return (
    <div aria-label="Loading course catalogue" role="status">
      <div className="skeleton" style={{ height: '2.5rem', width: '300px', marginBottom: '1rem' }} />
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem' }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton" style={{ height: '2rem', width: '120px', borderRadius: '20px' }} />
        ))}
      </div>
      <div 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
          gap: '1.5rem' 
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="skeleton" style={{ height: '200px', borderRadius: '8px' }} />
        ))}
      </div>
    </div>
  )
}
