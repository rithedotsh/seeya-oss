import { withBotId } from 'botid/next/config'
import { PRIVATE_PATHS } from './lib/private-paths.mjs'

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development'
// Vercel BotID on sign-up (see instrumentation-client.ts and lib/auth.ts). Set SEEYA_BOTID=0 to turn it off.
const botId = Boolean(process.env.VERCEL) && process.env.SEEYA_BOTID !== '0'

// Enforced now: rules that can't break any page (no framing by other sites, no <base> or
// plugin tricks, forms only post back to Seeya).
const CSP_ENFORCED = [
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join('; ')

// The full policy runs in report-only mode first: browsers log what it would block without
// blocking it. Once a party or two show no reports, rename the header to enforce it.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://vercel.com https://*.blob.vercel-storage.com https://*.public.blob.vercel-storage.com https://api.anthropic.com https://api.openai.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const nextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_SEEYA_BOTID: botId ? '1' : '' },
  // Self-hosting with Docker builds a standalone server (see Dockerfile).
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' } : {}),
  // Lets a phone on the same Wi-Fi open the dev server by your computer's network IP.
  // Example: DEV_ALLOWED_ORIGINS=192.168.1.20
  allowedDevOrigins: ['127.0.0.1', ...(process.env.DEV_ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    '/i/[slug]/og': ['./assets/fonts/**', './public/covers/**'],
    '/invitations/[slug]/opengraph-image': ['./assets/fonts/**', './public/covers/small/**'],
    '/games/[slug]/opengraph-image': ['./assets/fonts/**'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Content-Security-Policy', value: CSP_ENFORCED },
          { key: 'Content-Security-Policy-Report-Only', value: CSP_REPORT_ONLY },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        // The shared album is private: don't tell other sites its address either.
        source: '/a/:path*',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      ...PRIVATE_PATHS.map((path) => ({
        source: `${path}/:path*`,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      })),
    ]
  },
}

export default botId ? withBotId(nextConfig) : nextConfig
