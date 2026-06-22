import { NextResponse } from 'next/server'

export function GET() {
  return NextResponse.json({
    app: 'QMS Learning System',
    status: 'ok',
    architecture: 'modular-monolith',
  })
}
