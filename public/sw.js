self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'seeya', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url: data.url || '/events' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  let url = new URL(event.notification.data?.url || '/events', self.location.origin).href
  // Only ever open Seeya's own pages from a notification.
  if (new URL(url).origin !== self.location.origin) url = new URL('/events', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const win of windows) {
        if (win.url === url && 'focus' in win) return win.focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})
