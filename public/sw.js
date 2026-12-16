// Retire only the former Gatsby worker, leaving nested app workers alone.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('gatsby-plugin-offline-')) await caches.delete(name)
      }
      await self.registration.unregister()
    })(),
  )
})
