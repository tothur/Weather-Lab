const $=id=>document.getElementById(id)
// Catalog and grid coordinates are longitude first. GPS positions stay in memory.
let place, packed, snowPacked, searchKeys, requestID=0
const isResort=city=>city[5].split('|')[0]==='ski resort'
const skiCountries={HU:'Hungary',AT:'Austria',CH:'Switzerland',DE:'Germany',IT:'Italy',NO:'Norway',SE:'Sweden',SK:'Slovakia',RO:'Romania'}
const skiCountry=city=>skiCountries[city[4]]??city[4]
const rad=Math.PI/180
function distance(x,y,lon,lat){
 const a=Math.sin((lat-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(lat*rad)*Math.sin((lon-x)*rad/2)**2
 return 12742*Math.asin(Math.sqrt(Math.min(1,a)))
}
function nearest(rows,x,y,start){
 let best=Infinity,index
 rows.forEach((r,j)=>{
  const km=distance(x,y,r[start],r[start+1])
  if(km<best){best=km;index=j}
 })
 return [index,best]
}
function inside(x,y,area=0){
 const [w,s,e,n]=F.bounds[area]
 return x>=w&&x<=e&&y>=s&&y<=n
}
function coordinate(x,y){
 const city=F.catalog[nearest(F.catalog,x,y,1)[0]]
 return ['Near '+city[0],x,y,city[3],city[4],'',nearest(F.coords,x,y,0)[0]]
}
function formatCoords(x,y){
 return decimal(Math.abs(y).toFixed(3))+'° '+(y<0?tr('S'):tr('N'))+' · '+decimal(Math.abs(x).toFixed(3))+'° '+(x<0?tr('W'):tr('E'))
}

// Interpolate the dot product of the local zenith and Earth-fixed solar direction.
function solarDay(day,x,y,clock,offset){
 const zenith=[Math.cos(y*rad)*Math.cos(x*rad),Math.cos(y*rad)*Math.sin(x*rad),Math.sin(y*rad)]
 const dot=v=>v[0]*zenith[0]+v[1]*zenith[1]+v[2]*zenith[2]
 function altitude(minute){
  const k=(day+1)*144+minute/10,j=Math.floor(k),f=k-j
  const a=dot(F.directions[j]),b=dot(F.directions[j+1])
  const curvature=(dot(F.directions[j-1])-2*a+b)/2
  return Math.asin(Math.max(-1,Math.min(1,a+(b-a)*f+curvature*f*(f-1))))/rad
 }
 let noon=720-4*x
 noon-=1440*Math.floor((noon+offset)/1440)
 // Allow for the noon search and a full 12 hours on either side.
 const center=(day+1)*1440+noon
 if(center-745<10||center+745>=(F.directions.length-1)*10)return null
 let peak=-91
 for(let m=round(noon)-25,end=m+50;m<=end;m++){
  const h=altitude(m)
  if(h>peak){peak=h;noon=m}
 }
 const light=m=>altitude(m)>-.833
 const edge=sign=>{
  let low=0,high=720
  while(high-low>1){
   const mid=(low+high)>>1
   if(light(noon+mid*sign))low=mid
   else high=mid
  }
  return noon+sign*low
 }
 const rise=light(noon-720)?noon-720:edge(-1),set=edge(1)+1
 const minutes=peak<=-.833?0:Math.min(1440,set-rise)
 const events=minutes>0&&minutes<1440
 return [events?clock(rise):'—',clock(noon),events?clock(set):'—',minutes,altitude,noon,light]
}
// Stored in millimetres of water equivalent. 65535 is a missing sample.
function snowWater(node,step,depth=false){
 const encoded=snowPacked.getUint16((node*F.days.length*4+step)*4+(depth?2:0),true)
 return encoded===65535?null:encoded**2/250000
}
function placeTerrain(city){
 if(typeof terrainHeights==='undefined'||city[0].startsWith('Near '))return null
 const site=terrainHeights.sites[[city[1],city[2]]]
 const grid=terrainHeights.grid[F.coords[city[6]]]
 if(!Number.isFinite(site)||!Number.isFinite(grid))return null
 return {site,grid,offset:(grid-site)*0.0065}
}
function forecastAt(city){
 const terrain=placeTerrain(city)
 const [,x,y,zone,,,node]=city
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 const dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,day:'2-digit',month:'2-digit',year:'numeric'})
 const zoneFmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,timeZoneName:'short'})
 return F.days.map((d,k)=>{
  const start=Date.parse(d.date+'T00:00Z')
  const clock=m=>fmt.format(start+m*60000)
  function shift(m){
   const parts=Object.fromEntries(dayFmt.formatToParts(start+m*60000).map(p=>[p.type,+p.value]))
   return (Date.UTC(parts.year,parts.month-1,parts.day)-start)/86400000
  }
  const [hh,mm]=clock(720).split(':').map(Number)
  const localDate=new Date(start+shift(720)*86400000).toISOString().slice(0,10)
  const solar=solarDay(k,x,y,clock,hh*60+mm-720+shift(720)*1440)
  const sun=city===F.catalog[0]?d.sun:solar
  const points=d.points.map((original,j)=>{
   const minute=(j+1)*360
   const off=(node*F.days.length*4+k*4+j)*16
   const val=n=>packed.getInt16(off+n*2,true)
   const q=city===F.catalog[0]?[...original]:[clock(minute),val(0)/100,+(val(1)**2/1e6).toFixed(4),
    val(2)/100,(val(3)/10)%360,val(4)/100,val(5)/10,val(6)/100,val(7)/1000]
   if(terrain){
    // Preserve the model dew-point depression for derived relative humidity.
    q[1]+=terrain.offset
    q[7]+=terrain.offset
   }
   q.push(snowWater(node,k*4+j),snowWater(node,k*4+j,true))
   const delta=shift(minute)
   q.shift=delta>0?'+1 day':delta<0?'−1 day':''
   q.light=solar[6](minute)
   return q
  })
  const tz=zoneFmt.formatToParts(start+43200000).find(v=>v.type==='timeZoneName').value
  return {...d,sun,points,tz,localDate}
 })
}
function locationLabels(city){
 const [,x,y,zone,,,node]=city,name=placeName(city)
 const home=city===F.catalog[0]
 $('alpineNote').hidden=!isResort(city)
 if(isResort(city))$('alpineNote').textContent=city[5].split('|').includes('lift base')
  ?(hu?'Az előrejelzés a felvonó alsó állomására vonatkozik.':'Forecast for the lower lift station.')
  :tr('Forecast for the village. Slope temperatures can differ, especially during valley inversions.')
 $('locationName').textContent=name
 $('choose').setAttribute('aria-label',tr('Choose location')+' · '+name)
 $('summary').classList.toggle('away',!home)
 const terrain=placeTerrain(city)
 $('locationName').title=formatCoords(x,y)
 document.title='Weather Lab · '+name
 $('placeTime').textContent=name+' · '+zone.replaceAll('_',' ')+(F.catalog.includes(city)?'':(hu?' (becsült időzóna)':' (estimated)'))+'.'
 $('gridInfo').textContent=(hu?'Modellrácspont: ':'Model grid ')+formatCoords(wrap(F.coords[node][0]),F.coords[node][1])+(hu?' · A Nap helyzetének számításához használt koordináták: ':' · Solar position for ')+formatCoords(x,y)
 if(terrain){
  $('placeTime').textContent+=' · '+terrain.site+' m'
  $('gridInfo').textContent+=(hu?' · Modellmagasság ':' · Model elevation ')+terrain.grid+' m'+(hu?' · Hőmérsékleti magasságkorrekció ':' · Temperature adjustment ')+(terrain.offset>=0?'+':'')+decimal(terrain.offset.toFixed(1))+' °C'
 }

}
function selectPlace(city,keepMap=false){
 place=city
 D=forecastAt(city)
 loadEnvironment()
 locationLabels(city)
 focusPlace(keepMap); orient(city)
 buildDays()
 stop();show(i)
 updateSolarClock()
 if($('picker').open)$('picker').close()
}
const startupPlaceKey='weatherStartupPlace'
function startupPlace(){
 const saved=settings.get(startupPlaceKey)
 if(!saved)return F.catalog[0]
 if(!saved.startsWith('@'))return F.catalog.find(city=>cityKey(city)===saved)??F.catalog[0]
 const coords=saved.slice(1).split(',')
 if(coords.length===2&&coords.every(part=>part.trim())){
  const [x,y]=coords.map(Number)
  if(inside(x,y))return coordinate(x,y)
 }
 return F.catalog[0]
}
function selectFromPicker(city,remember=city){
 selectPlace(city)
 settings.set(startupPlaceKey,cityKey(remember))
}
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ł/g,'l').replace(/ø/g,'o')
function cityButton(city,subtitle){
 const btn=document.createElement('button')
 const info=document.createElement('small')
 btn.textContent=placeName(city)
 const terrain=placeTerrain(city)
 info.textContent=(subtitle||city[4]+' · '+formatCoords(city[1],city[2]))+(terrain?' · '+terrain.site+' m':'')
 btn.append(info)
 btn.onclick=()=>selectFromPicker(city)
 return btn
}
function results(){
 const input=normalize($('search').value.trim())
 const query=input.replace(/^siterep(?:ek)?(?= |$)/,'ski').replace(/^ski ausztria$/,'ski austria').replace(/^ski svajc$/,'ski switzerland').replace(/^ski magyarorszag$/,'ski hungary').replace(/^ski szlovakia$/,'ski slovakia')
 const ski=/^ski(?: resorts?| (hungary|austria|switzerland|germany|italy|norway|sweden|slovakia|romania))?$/.exec(query)
 for(const btn of document.querySelectorAll('[data-ski]')){
  btn.setAttribute('aria-pressed',query==='ski '+btn.dataset.ski.toLowerCase())
 }
 const out=$('results')
 out.replaceChildren()
 const pair=hu&&query.match(/^([+-]?\d+(?:,\d+)?)\s*(?:;|\s)\s*([+-]?\d+(?:,\d+)?)$/)
 const coords=pair?pair.map(s=>s.replace(',','.')):query.match(/^([+-]?\d+(?:\.\d+)?)\s*[, ]\s*([+-]?\d+(?:\.\d+)?)$/)
 if(coords){
  const x=+coords[2],y=+coords[1]
  if(inside(x,y))out.append(cityButton(coordinate(x,y)))
  else if(Math.abs(x)<=180&&Math.abs(y)<=90)offerCity(x,y)
  else out.textContent=tr('Enter latitude, longitude.')
  return
 }
 const ids=[]
 if(!query){
  for(const key of favorites){
   const city=F.catalog.find(c=>cityKey(c)===key)
   if(city)ids.push(F.catalog.indexOf(city))
   else if(key.startsWith('@')){
    const [x,y]=key.slice(1).split(',').map(Number)
    if(inside(x,y))out.append(cityButton(coordinate(x,y),'★ '+formatCoords(x,y)))
   }
  }
  ids.push(...[0,1,3,2,7,8,10,19,17,18])
 }else if(ski){
  F.catalog.forEach((c,j)=>{
   if(isResort(c)&&(!ski[1]||ski[1]===skiCountry(c).toLowerCase()))ids.push(j)
  })
  ids.sort((a,b)=>F.catalog[a][0].localeCompare(F.catalog[b][0]))
 }else{
  searchKeys.forEach((key,j)=>{if(key.includes(query))ids.push(j)})
  const rank=j=>searchKeys[j].split('|').reduce((n,s)=>Math.min(n,s===query?0:s.startsWith(query)?1:2),2)
  ids.sort((a,b)=>rank(a)-rank(b))
 }
 for(const j of [...new Set(ids)].slice(0,ski?ids.length:40)){
  const c=F.catalog[j]
  const info=isResort(c)?(hu?'Síterep · ':'Ski resort · ')+tr(skiCountry(c)):c[4]+' · '+formatCoords(c[1],c[2])
  out.append(cityButton(c,(favorites.includes(cityKey(c))?'★ ':'')+info))
 }
 if(!out.children.length)out.textContent=tr('No match. Try a city or Central European coordinates.')
 out.scrollTop=0
}
function offerCity(x,y){
 const [j,km]=nearest(F.catalog,x,y,1)
 $('results').replaceChildren(cityButton(F.catalog[j],round(km)+(hu?' km-re · ':' km away · ')+F.catalog[j][4]))
 $('message').textContent=tr('Outside regional coverage. Select the nearest supported city below.')
}
function openPicker(){
 stop()
 $('search').value=''
 $('message').textContent=''
 $('savePlace').textContent=favorites.includes(cityKey(place))?tr('Remove favorite'):tr('Save favorite')
 results()
 $('picker').showModal()
}
let favorites=[]
function cityKey(c){return (F.catalog.includes(c)?c[0]:'@')+c[1]+','+c[2]}
function setupLocations(){
 $('allSki').onclick=()=>{$('search').value=hu?'Síterepek':'Ski resorts';results()}
 searchKeys=F.catalog.map(([name,,,,cc,alias])=>normalize([name,alias,name+' '+cc,cityHU[cc+':'+name]||name].join('|')))
 try{favorites=JSON.parse(settings.get('weatherFavorites')||'[]').filter(v=>typeof v==='string')}catch{}
 $('choose').disabled=false
 $('choose').onclick=openPicker
 $('closePicker').onclick=()=>$('picker').close()
 $('picker').onclose=()=>{requestID++;$('locate').disabled=false}
 $('search').oninput=()=>{requestID++;$('locate').disabled=false;$('message').textContent='';results()}
 for(const btn of document.querySelectorAll('[data-ski]')){
  btn.onclick=()=>{
   $('search').value=btn.getAttribute('aria-pressed')==='true'?'':(hu?'Síterepek ':'Ski ')+tr(btn.dataset.ski)
   $('search').oninput()
  }
 }
 $('search').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('button')?.click()}
 $('savePlace').onclick=()=>{
  const key=cityKey(place),exists=favorites.includes(key)
  favorites=exists?favorites.filter(k=>k!==key):[key,...favorites]
  if(!settings.set('weatherFavorites',JSON.stringify(favorites)))$('message').textContent=tr('Saved for this session only.')
  $('savePlace').textContent=exists?tr('Save favorite'):tr('Remove favorite')
  results()
 }
 $('locate').onclick=()=>{
  if(!navigator.geolocation){$('message').textContent=tr('Location unavailable. Search instead.');return}
  $('search').value=''
  const id=++requestID
  $('locate').disabled=true
  $('message').textContent=tr('Finding your location…')
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(id!==requestID)return
   $('locate').disabled=false
   const {longitude:x,latitude:y}=coords
   if(!inside(x,y)){offerCity(x,y);return}
   const city=coordinate(x,y)
   const [gridLon,gridLat]=F.coords[city[6]]
   const lon=wrap(gridLon)
   const remembered=inside(lon,gridLat)?coordinate(lon,gridLat):F.catalog[nearest(F.catalog,x,y,1)[0]]
   selectFromPicker(city,remembered)
  },err=>{
   if(id!==requestID)return
   $('locate').disabled=false
   $('message').textContent=err.code===1?tr('Location permission denied. Search instead.'):tr('Location unavailable. Try again or search.')
  },{timeout:12000,maximumAge:0})
 }
}
