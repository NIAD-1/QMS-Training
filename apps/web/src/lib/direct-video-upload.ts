export type UploadProgressCallback = (percent: number) => void

export async function uploadVideoDirectToFirebase(
  file: File,
  onProgress?: UploadProgressCallback
): Promise<{ success: boolean; url: string; filename: string }> {
  // 1. Request signed direct upload URL from our backend
  const initRes = await fetch('/api/admin/get-video-upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type || 'video/mp4',
    }),
  })

  let initData: any
  try {
    initData = await initRes.json()
  } catch {
    throw new Error('Unable to connect to upload authorization service. Please check your connection.')
  }

  if (!initRes.ok || !initData?.uploadUrl) {
    throw new Error(initData?.error || 'Failed to authorize direct video upload.')
  }

  const { uploadUrl, publicUrl, contentType } = initData

  // 2. Perform direct browser-to-Firebase Storage PUT upload
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl, true)
    xhr.setRequestHeader('Content-Type', contentType || file.type || 'video/mp4')

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100))
          onProgress(percent)
        }
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100)
        resolve({
          success: true,
          url: publicUrl,
          filename: file.name,
        })
      } else {
        const responseText = xhr.responseText || ''
        let friendlyError = `Upload to Firebase Storage failed with status ${xhr.status}.`

        if (responseText.includes('UserProjectAccountProblem') || responseText.includes('billing account')) {
          friendlyError =
            'Firebase Storage upload blocked: The Google Cloud billing account for project "shee-6b131" is closed/disabled. Please reactivate billing in your Firebase Console (console.firebase.google.com).'
        } else if (responseText.includes('AccessDenied') || responseText.includes('SignatureDoesNotMatch')) {
          friendlyError = 'Firebase Storage signature expired or denied. Please try again.'
        }

        reject(new Error(friendlyError))
      }
    }

    xhr.onerror = () => {
      reject(new Error('Network error occurred while uploading directly to Firebase Storage. Please check your internet connection.'))
    }

    xhr.ontimeout = () => {
      reject(new Error('Upload connection timed out.'))
    }

    xhr.send(file)
  })
}
