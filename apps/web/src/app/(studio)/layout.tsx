import type { ReactNode } from 'react'

export default function StudioLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="studio-layout-root">
      {children}
    </div>
  )
}
