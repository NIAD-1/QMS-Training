import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/modules/auth/authorization'
import { fetchAnnexure09Records, generateAnnexure09Csv } from '@/modules/reporting/annexure-09-generator'

export async function GET(req: NextRequest) {
  try {
    await requireRole(['ADMIN', 'SUPERVISOR', 'AUDITOR'])

    const records = await fetchAnnexure09Records()
    const csvContent = generateAnnexure09Csv(records)
    const today = new Date().toISOString().split('T')[0]

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="ANNEXURE-09-NAFDAC-QMS-017-04-Training-Register-${today}.csv"`,
        'Cache-Control': 'no-store, private',
      },
    })
  } catch (error) {
    console.error('Error generating Annexure 09 CSV:', error)
    return NextResponse.json({ error: 'Failed to generate Annexure 09 Training Register CSV' }, { status: 500 })
  }
}
