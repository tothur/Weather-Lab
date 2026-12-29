const name='weather-lab-orbital-13'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','style.css?v=8','i18n.js?v=13','ensemble.css?v=5','ensemble.js?v=5','terrain.js?v=1','locations.js?v=6','map.js?v=6','environment.js?v=4','app.js?v=10','globe.js?v=7','forecast.js?v=7','atmosphere.js?v=6','index.html','fonts/extended.woff2','fonts/inter.woff2','fonts/plex.woff2','fonts/unbounded.woff2','favicon.svg?v=5','favicon-32.png','icon-180.png?v=4','icon-192.png?v=4','icon-512.png?v=4','manifest.webmanifest','lines.json'])
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 await clients.claim()
 await caches.delete('weather-lab-orbital-12')
})())
self.onfetch=e=>{
 if(new URL(e.request.url).pathname.endsWith('.gz'))return
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 // Deliver the network response immediately, keeping the worker alive for
 // the offline copy. A storage quota error must not discard a fresh run.
 const cache=caches.open(name)
 const network=fetch(e.request,{cache:'no-cache'}).then(response=>{
  if(!response.ok)throw Error('Network response '+response.status)
  return response
 })
 e.waitUntil(network.then(response=>{
  const copy=response.clone()
  return cache.then(c=>c.put(e.request,copy))
 }).catch(()=>{}))
 e.respondWith(network.catch(async()=>await (await cache).match(e.request)||Response.error()))
}
