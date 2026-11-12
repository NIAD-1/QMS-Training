import type { NextConfig } from 'next'
import path from 'path'

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // Jitsi's External API is loaded as a script into the Academy page.
      // Its meeting UI itself runs in a separate iframe, covered by frame-src.
      "script-src 'self' 'unsafe-inline' https://meet.jit.si",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://*.googleusercontent.com https://storage.googleapis.com https://*.firebasestorage.app",
      "media-src 'self' blob: https://storage.googleapis.com https://*.firebasestorage.app https://meet.jit.si",
      "frame-src 'self' https://meet.jit.si https://www.youtube.com https://player.vimeo.com",
      "connect-src 'self' https://storage.googleapis.com https://*.firebasestorage.app https://meet.jit.si",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
    ].join('; '),
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(self "https://meet.jit.si"), microphone=(self "https://meet.jit.si"), geolocation=(), payment=(), usb=()',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: path.resolve(__dirname, '../../'),
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
