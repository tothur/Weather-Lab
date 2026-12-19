// The same expansion state keeps the four six-hour readings aligned.
let cloudsOpen=false,cloudLayers,cloudRequest
function cloudRow(slot,total){
 const labels=hu?['Alacsony','Középszintű','Magas']:['Low','Middle','High']
 const rows=labels.map((label,k)=>
  `<div class="cloudLevel" hidden><dt>${label}</dt><dd data-cloud="${3*slot+k}"></dd></div>`).join('')
 return `<div class="cloudRow"><dt><button class="cloudToggle" aria-expanded="${cloudsOpen}">${tr('Cloud cover')}${glyph('down')}</button></dt><dd>${total}</dd></div>`+rows
}
function displayClouds(){
 for(const button of $('hours').querySelectorAll('.cloudToggle'))button.setAttribute('aria-expanded',cloudsOpen)
 for(const cell of $('hours').querySelectorAll('[data-cloud]')){
  cell.parentElement.hidden=!cloudsOpen
  if(!cloudsOpen)continue
  const offset=(place[6]*F.days.length+i)*12+Number(cell.dataset.cloud)
  const value=cloudLayers?.[offset]
  cell.textContent=value==null?(cloudRequest?'…':'—'):value+'%'
  if(value!=null){
   const bar=document.createElement('span')
   bar.className='micro'
   bar.setAttribute('aria-hidden','true')
   const fill=document.createElement('i')
   fill.style.width=value+'%'
   bar.append(fill)
   cell.prepend(bar)
  }
 }
}
function toggleClouds(){
 cloudsOpen=!cloudsOpen
 if(cloudsOpen&&!cloudLayers&&!cloudRequest){
  cloudRequest=loadSnapshot('clouds.gz?cycle='+F.cycle,data=>{
   if(data.cycle!==F.cycle||JSON.stringify(data.coords)!==JSON.stringify(F.coords))throw Error('Cloud grid mismatch')
   const values=decodeBytes(data.layers)
   if(values.length!==F.coords.length*F.days.length*12||values.some(v=>v>100))throw Error('Invalid cloud cover')
   return values
  }).then(values=>{cloudLayers=values}).catch(error=>console.warn('Cloud layers unavailable',error))
   .finally(()=>{cloudRequest=null;displayClouds()})
 }
 displayClouds()
}

// Daily overviews use noon UTC. Now mode uses the actual six-hour frame,
// including the following midnight for the last sample of each UTC day.
let jetsOn=false
const jetFields=new Map(),jetRequests=new Map()
const jetLead=()=>currentFrame?(currentFrame.step+1)*6:i*24+12
const jetField=()=>jetsOn&&jetFields.get(jetLead())
function syncWindButtons(){
 $('flow').setAttribute('aria-pressed',!jetsOn&&cloudFlow)
 $('streams').setAttribute('aria-pressed',!jetsOn&&showFlow)
 for(const button of document.querySelectorAll('.jetToggle')){
  button.setAttribute('aria-pressed',jetsOn)
  button.title=hu?'Futóáramlások · 250 hPa':'Jet streams · 250 hPa'
  button.setAttribute('aria-label',button.title)
 }
}
function setJets(on){
 jetsOn=on
 syncWindButtons()
 draw()
}
function updateJets(){
 syncWindButtons()
 const note=$('jetNote')
 note.hidden=!jetsOn||!activeMap()
 if(note.hidden)return
 const lead=jetLead()
 if(jetFields.has(lead)){
  note.textContent=(hu?'Futóáramlás':'Jet stream')+' · 250 hPa · ≥108 km/h · '+mapUTC()
  return
 }
 note.textContent=hu?'Futóáramlások betöltése…':'Loading jet streams…'
 if(jetRequests.has(lead)||dragDay)return
 const url='frames/jet-'+String(lead).padStart(3,'0')+'.gz?cycle='+F.cycle
 const request=loadSnapshot(url,data=>{
  if(data.cycle!==F.cycle||data.lead!==lead)throw Error('Jet time mismatch')
  const bytes=decodeBytes(data.wind)
  if(bytes.length!==360*181*2)throw Error('Incomplete jet field')
  return new Int8Array(bytes.buffer)
 }).then(field=>{
  jetFields.set(lead,field)
  if(jetsOn&&mode!=='report'&&jetLead()===lead)draw()
 }).catch(error=>{
  console.warn(error)
  if(jetsOn&&jetLead()===lead)note.textContent=hu?'Futóáramlás nem érhető el':'Jet streams unavailable'
 }).finally(()=>jetRequests.delete(lead))
 jetRequests.set(lead,request)
}
for(const button of document.querySelectorAll('.jetToggle'))button.onclick=()=>setJets(!jetsOn)

// Bilinear interpolation of signed east and north components before
// thresholding, in geographic coordinates, before either map projection.
function jetVector(field,lon,lat){
 const x=(lon%360+360)%360,y=clamp(90-lat,0,180)
 const a=Math.floor(x),b=Math.min(179,Math.floor(y))
 const j=b*360+a,k=a===359?j-359:j+1,t=x-a,f=y-b
 function sample(base){
  const u=j+base,v=k+base
  return (field[u]*(1-t)+field[v]*t)*(1-f)+(field[u+360]*(1-t)+field[v+360]*t)*f
 }
 const east=sample(0),north=sample(360*181)
 return east*east+north*north>=900?[east,north]:[0,0]
}
