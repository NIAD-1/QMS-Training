import * as dotenv from 'dotenv'
import { resolve } from 'path'
dotenv.config({ path: resolve(process.cwd(), '.env') })

import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getStorage } from 'firebase-admin/storage'

const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp({
  credential: cert(serviceAccount),
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
})

async function setCors() {
  console.log('Configuring CORS for Firebase Storage Bucket...')
  const bucket = getStorage(app).bucket()
  
  const corsConfiguration = [
    {
      origin: ['*'], // Allow any origin (including Netlify, local, etc)
      method: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
      responseHeader: ['Content-Type', 'Authorization', 'Content-Disposition', 'Content-Length', 'x-goog-resumable'],
      maxAgeSeconds: 3600,
    },
  ]

  try {
    await bucket.setCorsConfiguration(corsConfiguration)
    console.log('✅ CORS successfully updated for the Firebase Storage bucket!')
  } catch (error) {
    console.error('❌ Failed to update CORS:', error)
  }
}

setCors().catch(console.error)
