import { NextResponse } from 'next/server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/modules/auth/session'
import { verifySessionAccess } from '@/modules/live-training/repository'
import { createJitsiToken, getJitsiConfiguration } from '@/modules/live-training/jitsi'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ sessionId: string }> }

export async function POST(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 })
  }

  const { sessionId } = await params
  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      status: true,
      visibility: true,
      deliveryProvider: true,
      joinUrl: true,
      createdById: true,
    },
  })

  if (!session || session.deliveryProvider !== 'JITSI' || !session.joinUrl) {
    return NextResponse.json({ error: 'Jitsi room is not configured for this session.' }, { status: 404 })
  }

  if (session.status !== 'LIVE') {
    return NextResponse.json({ error: 'The organizer has not opened this session yet.' }, { status: 409 })
  }

  const access = await verifySessionAccess(sessionId, user.id)
  if (!access.hasAccess) {
    return NextResponse.json({ error: 'You do not have access to this live session.' }, { status: 403 })
  }

  try {
    const configuration = getJitsiConfiguration()
    const roomName = new URL(session.joinUrl).pathname.split('/').filter(Boolean).at(-1)

    if (!roomName) {
      return NextResponse.json({ error: 'Jitsi room name is invalid.' }, { status: 503 })
    }

    if (!configuration.tokenAuthenticationEnabled && session.visibility === 'PRIVATE') {
      return NextResponse.json(
        { error: 'Private Jitsi rooms require JWT authentication. Configure the Jitsi JWT settings before hosting.' },
        { status: 503 },
      )
    }

    const token = configuration.tokenAuthenticationEnabled
      ? createJitsiToken({
          appId: configuration.appId,
          appSecret: configuration.appSecret,
          domain: configuration.jwtSubject,
          roomName,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            moderator: user.role === 'ADMIN' || user.role === 'SUPERVISOR' || session.createdById === user.id,
          },
        })
      : null

    return NextResponse.json(
      {
        domain: configuration.domain,
        roomName,
        token,
        securityMode: token ? 'authenticated' : 'open-room',
      },
      { headers: { 'Cache-Control': 'no-store, private' } },
    )
  } catch (error) {
    console.error('[jitsi-token] Configuration error:', error)
    return NextResponse.json({ error: 'Jitsi is not configured correctly.' }, { status: 503 })
  }
}
