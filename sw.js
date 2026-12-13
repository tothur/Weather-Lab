const name='weather-lab-orbital-03'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','style.css','locations.js','map.js','environment.js','app.js','globe.js','forecast.js','index.html','fonts/extended.woff2','fonts/inter.woff2','fonts/plex.woff2','fonts/unbounded.woff2','icon.svg','icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest','lines.json','forecast.gz'])
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(clients.claim())
self.onfetch=e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(name)
 try{
 const r=await fetch(e.request,{cache:'no-cache'})
 if(!r.ok)throw Error()
 await c.put(e.request,r.clone())
 return r
 }catch{return await c.match(e.request)||Response.error()}
 })())
}
