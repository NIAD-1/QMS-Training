import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import path from 'path'
import { getCurrentUser } from '@/modules/auth/session'

export const dynamic = 'force-dynamic'

function getV4SignedUploadUrl({
  bucket,
  clientEmail,
  privateKey,
  objectName,
  contentType,
}: {
  bucket: string
  clientEmail: string
  privateKey: string
  objectName: string
  contentType: string
}) {
  const date = new Date()
  const dateStamp = date.toISOString().replace(/[:-]|\.\d{3}/g, '').substring(0, 8)
  const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, '').substring(0, 15) + 'Z'
  const credentialScope = `${dateStamp}/auto/storage/goog4_request`

  const host = 'storage.googleapis.com'
  // Encode URI path while preserving forward slashes
  const canonicalUri = `/${bucket}/${encodeURIComponent(objectName).replace(/%2F/g, '/')}`

  const cleanContentType = (contentType || 'video/mp4').toLowerCase().trim()

  const queryParams = [
    `X-Goog-Algorithm=GOOG4-RSA-SHA256`,
    `X-Goog-Credential=${encodeURIComponent(clientEmail + '/' + credentialScope)}`,
    `X-Goog-Date=${amzDate}`,
    `X-Goog-Expires=7200`, // 2 hours valid for large uploads
    `X-Goog-SignedHeaders=content-type%3Bhost`,
  ]
    .sort()
    .join('&')

  const canonicalHeaders = `content-type:${cleanContentType}\nhost:${host}\n`
  const signedHeaders = 'content-type;host'
  const payloadHash = 'UNSIGNED-PAYLOAD'

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    queryParams,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n')

  const stringToSign = [
    'GOOG4-RSA-SHA256',
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n')

  const signer = crypto.createSign('RSA-SHA256')
  signer.update(stringToSign)
  const signature = signer.sign(privateKey, 'hex')

  const uploadUrl = `https://${host}${canonicalUri}?${queryParams}&X-Goog-Signature=${signature}`
  const publicUrl = `https://${host}${canonicalUri}`

  return { uploadUrl, publicUrl }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERVISOR')) {
      return NextResponse.json({ error: 'Unauthorized. Admin or Supervisor role required.' }, { status: 401 })
    }

    const body = await req.json()
    const { filename, contentType } = body

    if (!filename) {
      return NextResponse.json({ error: 'Filename is required.' }, { status: 400 })
    }

    const ext = path.extname(filename).toLowerCase()
    const allowedExts = ['.mp4', '.webm', '.mov', '.m4v', '.ogg']
    if (!allowedExts.includes(ext)) {
      return NextResponse.json(
        { error: `Unsupported video format (${ext}). Allowed formats: .mp4, .webm, .mov` },
        { status: 400 }
      )
    }

    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
    const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'shee-6b131.firebasestorage.app'

    if (!clientEmail || !privateKey) {
      return NextResponse.json(
        { error: 'Firebase credentials are not configured on the server.' },
        { status: 500 }
      )
    }

    const timestamp = Date.now()
    const baseName = path.basename(filename, ext).replace(/[^a-zA-Z0-9_-]/g, '_')
    const objectPath = `videos/${timestamp}_${baseName}${ext}`

    const { uploadUrl, publicUrl } = getV4SignedUploadUrl({
      bucket,
      clientEmail,
      privateKey,
      objectName: objectPath,
      contentType: contentType || 'video/mp4',
    })

    return NextResponse.json({
      success: true,
      uploadUrl,
      publicUrl,
      objectPath,
      contentType: contentType || 'video/mp4',
    })
  } catch (err: any) {
    console.error('Error generating signed upload URL:', err)
    return NextResponse.json({ error: err?.message || 'Failed to initialize direct upload.' }, { status: 500 })
  }
}
