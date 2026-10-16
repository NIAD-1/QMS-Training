import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/modules/auth/authorization'
import { fetchAnnexure09Records, generateAnnexure09DocxBuffer } from '@/modules/reporting/annexure-09-generator'

export async function GET(req: NextRequest) {
  try {
    await requireRole(['ADMIN', 'SUPERVISOR', 'AUDITOR'])

    const records = await fetchAnnexure09Records()
    const docxBuffer = await generateAnnexure09DocxBuffer(records)
    const today = new Date().toISOString().split('T')[0]

    return new Response(new Uint8Array(docxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="ANNEXURE-09-NAFDAC-QMS-017-04-Training-Register-${today}.docx"`,
        'Cache-Control': 'no-store, private',
      },
    })
  } catch (error) {
    console.error('Error generating Annexure 09 DOCX:', error)
    return NextResponse.json({ error: 'Failed to generate Annexure 09 Training Register DOCX' }, { status: 500 })
  }
}
