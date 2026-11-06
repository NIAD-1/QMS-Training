'use client'

import { useEffect, useRef, useState } from 'react'

type MeetingOptions = {
  roomName: string
  width: string
  height: string
  parentNode: HTMLElement
  jwt?: string
  userInfo: { displayName: string }
  configOverwrite: Record<string, unknown>
  interfaceConfigOverwrite: Record<string, unknown>
}

type MeetingApi = { dispose: () => void }
type MeetingConstructor = new (domain: string, options: MeetingOptions) => MeetingApi

declare global {
  interface Window {
    JitsiMeetExternalAPI?: MeetingConstructor
  }
}

type Props = {
  sessionId: string
  displayName: string
  title: string
}

function loadJitsiApi(domain: string) {
  if (window.JitsiMeetExternalAPI) return Promise.resolve()

  return new Promise<void>((resolve, reject) => {
    const scriptId = 'nafdac-jitsi-external-api'
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Jitsi could not be loaded.')), { once: true })
      return
    }

    const script = document.createElement('script')
    script.id = scriptId
    script.src = `https://${domain}/external_api.js`
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Jitsi could not be loaded.'))
    document.head.appendChild(script)
  })
}

export function JitsiMeeting({ sessionId, displayName, title }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'open-room' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let disposed = false
    let api: MeetingApi | null = null

    async function join() {
      try {
        const response = await fetch(`/api/live-training/sessions/${sessionId}/jitsi-token`, {
          method: 'POST',
          cache: 'no-store',
        })
        const credentials = await response.json()
        if (!response.ok) throw new Error(credentials.error || 'Unable to authorize this Jitsi session.')

        await loadJitsiApi(credentials.domain)
        if (disposed || !mountRef.current || !window.JitsiMeetExternalAPI) return

        api = new window.JitsiMeetExternalAPI(credentials.domain, {
          roomName: credentials.roomName,
          width: '100%',
          height: '100%',
          parentNode: mountRef.current,
          ...(credentials.token ? { jwt: credentials.token } : {}),
          userInfo: { displayName },
          configOverwrite: {
            prejoinConfig: { enabled: true },
            startWithAudioMuted: true,
            startWithVideoMuted: true,
            disableDeepLinking: true,
          },
          interfaceConfigOverwrite: {
            APP_NAME: 'NAFDAC QMS Academy',
            MOBILE_APP_PROMO: false,
          },
        })
        setStatus(credentials.securityMode === 'open-room' ? 'open-room' : 'ready')
      } catch (cause) {
        if (disposed) return
        setError(cause instanceof Error ? cause.message : 'Unable to open the classroom.')
        setStatus('error')
      }
    }

    void join()
    return () => {
      disposed = true
      api?.dispose()
    }
  }, [displayName, sessionId])

  return (
    <div className="jitsi-meeting-shell">
      {status === 'loading' && <div className="jitsi-meeting-state" role="status">Connecting to the classroom…</div>}
      {status === 'error' && (
        <div className="jitsi-meeting-state jitsi-meeting-error" role="alert">
          <strong>Classroom unavailable</strong>
          <span>{error}</span>
        </div>
      )}
      {status === 'open-room' && (
        <p className="jitsi-open-room-notice">
          This room is hosted without Jitsi JWT authentication. Anyone with its meeting link may be able to join.
        </p>
      )}
      <div ref={mountRef} className="jitsi-meeting-frame" aria-label={title} />
    </div>
  )
}
