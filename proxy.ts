import { type NextRequest, NextResponse } from 'next/server'
import { featurePaths, features } from '@/lib/features'

// Answers 404 for pages that belong to a feature switched off with FEATURE_*=false.
// API routes check the flags themselves (findAlbum, findGame), because routing uploads
// through proxy would buffer and cap their request bodies.
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  for (const { feature, pattern } of featurePaths) {
    if (!features[feature] && pattern.test(path)) {
      if (feature === 'signups') return NextResponse.redirect(new URL('/sign-in', request.url))
      return new NextResponse('Not found', { status: 404 })
    }
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/a/:path*', '/b/:path*', '/g/:path*', '/events/:path*', '/tv/:path*', '/games/:path*', '/play/:path*',
    '/sign-up', '/invitations/:path*',
  ],
}
