// Only keep this app's static files, never a redirect, sign-in page or API response.
const cacheName = 'little-game-island-f10dad72aba5302f'
const appURL = new URL('./', self.registration.scope).href
const files = ['./', 'manifest.webmanifest', 'app-192.png', 'app-512.png', 'touch.png'].map(
  (path) => new URL(path, appURL).href,
)
async function cacheable(response, url) {
  if (!response.ok || response.redirected || response.type !== 'basic') return false
  if (url === appURL) return (await response.clone().text()).includes('id="library"')
  return response.headers.get('content-type')?.includes(url.endsWith('png') ? 'image/png' : 'json')
}
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await Promise.all(
        files.map(async (url) => {
          const response = await fetch(url, { cache: 'reload' })
          if (await cacheable(response, url)) await cache.put(url, response)
        }),
      )
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('little-game-island-') && name !== cacheName) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = request.url === new URL('index.html', appURL).href ? appURL : request.url
  if (!files.includes(url)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(request)
        if (await cacheable(response, url)) await cache.put(url, response.clone()).catch(() => {})
        return response
      } catch (error) {
        const offline = await cache.match(url)
        if (offline) return offline
        throw error
      }
    })(),
  )
})
