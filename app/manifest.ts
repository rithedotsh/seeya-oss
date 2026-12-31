import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'seeya!',
    short_name: 'seeya!',
    description: 'Invites people actually reply to.',
    start_url: '/events',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fff1c7',
    theme_color: '#fff1c7',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}
