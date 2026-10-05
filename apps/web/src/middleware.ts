import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

const SESSION_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'qms_session'

export function middleware(request: NextRequest) {
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value

  if (!sessionToken) {
    const loginUrl = new URL('/login', request.url)
    // Only permit local relative paths in the redirect target to prevent open redirect vulnerabilities
    const pathname = request.nextUrl.pathname
    if (pathname.startsWith('/') && !pathname.startsWith('//')) {
      loginUrl.searchParams.set('from', pathname)
    }
    return NextResponse.redirect(loginUrl)
  }

  const response = NextResponse.next()

  // Apply defense-in-depth security headers
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload')

  return response
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/courses/:path*',
    '/certificates/:path*',
    '/team/:path*',
    '/admin/:path*',
    '/audit/:path*',
    '/profile/:path*',
    '/reporting/:path*',
  ],
}
