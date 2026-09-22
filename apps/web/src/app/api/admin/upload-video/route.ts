import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs/promises'
import { getCurrentUser } from '@/modules/auth/session'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERVISOR')) {
      return NextResponse.json({ error: 'Unauthorized. Admin or Supervisor role required.' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No video file provided.' }, { status: 400 })
    }

    const ext = path.extname(file.name).toLowerCase()
    const allowedExts = ['.mp4', '.webm', '.mov', '.m4v', '.ogg']
    if (!allowedExts.includes(ext)) {
      return NextResponse.json(
        { error: `Unsupported video format (${ext || 'unknown'}). Please upload an .mp4, .webm, or .mov file.` },
        { status: 400 }
      )
    }

    // Sanitize filename to avoid collisions and invalid characters
    const timestamp = Date.now()
    const baseName = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '_')
    const finalFilename = `${timestamp}_${baseName}${ext}`

    // Ensure uploads/videos directory exists inside public folder
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'videos')
    await fs.mkdir(uploadsDir, { recursive: true })

    const filePath = path.join(uploadsDir, finalFilename)
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    await fs.writeFile(filePath, buffer)

    const publicUrl = `/uploads/videos/${finalFilename}`

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename: finalFilename,
      size: file.size,
    })
  } catch (error: any) {
    console.error('Video upload error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to upload video file.' }, { status: 500 })
  }
}
