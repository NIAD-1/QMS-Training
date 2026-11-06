import crypto from 'node:crypto'

type JitsiTokenInput = {
  appId: string
  appSecret: string
  domain: string
  roomName: string
  user: { id: string; name: string; email: string; moderator: boolean }
  now?: number
}

function base64Url(value: string | Buffer) {
  return Buffer.from(value).toString('base64url')
}

export function createJitsiToken({ appId, appSecret, domain, roomName, user, now = Math.floor(Date.now() / 1000) }: JitsiTokenInput) {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = base64Url(JSON.stringify({
    aud: appId,
    iss: appId,
    sub: domain,
    room: roomName,
    nbf: now - 5,
    exp: now + 4 * 60 * 60,
    context: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        moderator: user.moderator,
      },
    },
  }))
  const unsigned = `${header}.${payload}`
  const signature = crypto.createHmac('sha256', appSecret).update(unsigned).digest('base64url')
  return `${unsigned}.${signature}`
}

export function createJitsiRoomName() {
  return `nafdac-qms-${crypto.randomBytes(24).toString('hex')}`
}

export function getJitsiConfiguration() {
  const domain = (process.env.JITSI_DOMAIN || '').trim().toLowerCase()
  const appId = process.env.JITSI_JWT_APP_ID?.trim() || ''
  const appSecret = process.env.JITSI_JWT_APP_SECRET?.trim() || ''
  const jwtSubject = process.env.JITSI_JWT_SUB?.trim().toLowerCase() || 'meet.jitsi'

  if (Boolean(appId) !== Boolean(appSecret)) {
    throw new Error('JITSI_JWT_APP_ID and JITSI_JWT_APP_SECRET must both be configured, or both be empty.')
  }

  if (domain && !/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(domain)) {
    throw new Error('JITSI_DOMAIN must be a hostname without a scheme or path.')
  }
  if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(jwtSubject)) {
    throw new Error('JITSI_JWT_SUB must be a hostname without a scheme or path.')
  }

  return {
    domain: domain || 'meet.jit.si',
    jwtSubject,
    appId,
    appSecret,
    tokenAuthenticationEnabled: Boolean(appId && appSecret),
  }
}
