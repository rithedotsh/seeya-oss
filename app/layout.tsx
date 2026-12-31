import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import { Bricolage_Grotesque, Figtree } from 'next/font/google'
import { InsightsBeacon } from '@/components/insights-beacon'
import { insightsEnabled } from '@/lib/insights'
import './globals.css'
import { siteUrl } from '@/lib/site-url'

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' })
const body = Figtree({ subsets: ['latin'], variable: '--font-figtree' })

/**
 * Built per request on self-hosted installs, so SITE_URL is read when the container starts
 * instead of being baked into the image. Vercel builds keep static pages, since each
 * deployment already knows its own address at build time.
 */
export async function generateMetadata(): Promise<Metadata> {
  if (!process.env.VERCEL) await connection()
  return {
    metadataBase: new URL(siteUrl() ?? 'http://localhost:3000'),
    openGraph: { siteName: 'Seeya', images: [{ url: '/party.png' }] },
    title: {
      default: 'seeya! — invites people actually reply to',
      template: '%s · seeya!',
    },
    applicationName: 'seeya!',
    appleWebApp: { capable: true, title: 'seeya!', statusBarStyle: 'default' },
    formatDetection: { telephone: false },
    description:
      'Invites people actually reply to. One link on WhatsApp, real headcounts, gentle nudges, and the food, gifts and thank-yous sorted for parties at home.',
    icons: {
      icon: [
        { url: '/icon-32.png', sizes: '32x32', type: 'image/png' },
        { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
        { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      apple: '/apple-icon.png',
    },
  }
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#fff1c7',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} bg-background`}>
      <body className="min-h-dvh antialiased">
        {children}
        {/* Vercel Web Analytics (cookieless) only runs on Vercel deployments; self-hosted installs have no analytics. */}
        {process.env.NODE_ENV === 'production' && process.env.VERCEL && <Analytics />}
        {/* Seeya's own cookieless page and click counts. Off unless SEEYA_INSIGHTS=1. */}
        {insightsEnabled() && <InsightsBeacon />}
      </body>
    </html>
  )
}
