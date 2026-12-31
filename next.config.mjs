/** @type {import('next').NextConfig} */
const nextConfig = {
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
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        // The shared album is private: keep its pages and files out of search engines.
        source: '/a/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        source: '/api/album/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      },
    ]
  },
}

export default nextConfig
