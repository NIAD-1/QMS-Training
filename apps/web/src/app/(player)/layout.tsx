import type { ReactNode } from 'react'

export default function PlayerLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="player-layout-root">
      {children}
    </div>
  )
}
