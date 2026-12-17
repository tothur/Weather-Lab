const name='weather-lab-orbital-03'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 // The page validates the snapshot before registering the worker. Reuse
 // that HTTP-cache entry when seeding the offline copy on a first visit.
 const snapshot = new Request(new URL('forecast.gz', self.registration.scope), {cache:'force-cache'})
 await c.addAll(['./','style.css','i18n.js','locations.js','map.js','environment.js','app.js','globe.js','forecast.js','index.html','fonts/extended.woff2','fonts/inter.woff2','fonts/plex.woff2','fonts/unbounded.woff2','favicon.svg?v=5','favicon-32.png','icon-180.png?v=4','icon-192.png?v=4','icon-512.png?v=4','manifest.webmanifest','lines.json',snapshot])
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(clients.claim())
self.onfetch=e=>{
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
