import { initializeApp, getApps, getApp } from 'firebase/app'
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCyY3YADOOO3dNEYfELlm1E6qhz1HmXlCg',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'gsdp-inspections.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'gsdp-inspections',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'gsdp-inspections.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '644430675438',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:644430675438:web:26dbd1d6dc0f2b45baa2ff',
  measurementId: 'G-SV1BT6E64R',
}

function getFirebaseApp() {
  if (getApps().length > 0) {
    return getApp()
  }
  return initializeApp(firebaseConfig)
}

export type UploadProgressCallback = (percent: number) => void

export async function uploadVideoDirectToFirebase(
  file: File,
  onProgress?: UploadProgressCallback
): Promise<{ success: boolean; url: string; filename: string }> {
  const app = getFirebaseApp()
  const storage = getStorage(app)

  // Attempt anonymous sign-in if enabled on Firebase project to satisfy rules
  try {
    const { getAuth, signInAnonymously } = await import('firebase/auth')
    const auth = getAuth(app)
    if (!auth.currentUser) {
      await signInAnonymously(auth)
    }
  } catch {
    // If anonymous auth is not enabled, continue with standard bucket access
  }

  const timestamp = Date.now()
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storageRef = ref(storage, `videos/${timestamp}_${cleanName}`)

  const metadata = {
    contentType: file.type || 'video/mp4',
  }

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, metadata)

    uploadTask.on(
      'state_changed',
      (snapshot: any) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const progress = Math.min(99, Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100))
          onProgress(progress)
        }
      },
      (error: any) => {
        let errorMsg = error?.message || 'Upload to Firebase Storage failed.'

        if (error?.code === 'storage/unauthorized') {
          errorMsg =
            'Firebase Storage blocked upload (unauthorized). In Firebase Console -> Storage -> Rules, please ensure rules allow read/write: "allow read, write: if true;" or enable Anonymous Authentication in Firebase Authentication.'
        } else if (error?.code === 'storage/quota-exceeded') {
          errorMsg = 'Firebase Storage quota exceeded.'
        } else if (error?.code === 'storage/canceled') {
          errorMsg = 'Video upload was cancelled.'
        }

        reject(new Error(errorMsg))
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref)
          if (onProgress) onProgress(100)
          resolve({
            success: true,
            url: downloadUrl,
            filename: file.name,
          })
        } catch (err: any) {
          reject(new Error(err?.message || 'Failed to retrieve uploaded video URL.'))
        }
      }
    )
  })
}
