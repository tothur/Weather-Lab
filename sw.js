const name='weather-lab-1'
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','style.css','locations.js','map.js','environment.js','app.js','icon.svg','icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest','lines.json','forecast.gz'])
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
