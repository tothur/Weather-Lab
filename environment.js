// Optional feeds are sampled at the AIFS valid times, always in UTC.
const feeds=[
 ['api','forecast',['uv_index','visibility'],16],
 ['air-quality-api','air-quality',['european_aqi','pm2_5','pm10'],7]
]
const envPrompt=$('envNote').textContent,envLabel=$('envTitle').textContent
let envEnabled=localStorage.environment==='on',envData=[],envRequest,envTimer
const envCache='weather-lab-env:'
function cacheFeed(key,value){
 try{
  const keys=Object.keys(localStorage).filter(k=>k.startsWith(envCache))
  if(keys.length>=80)localStorage.removeItem(keys[0])
  localStorage.setItem(key,JSON.stringify(value))
 }catch{} // Storage may be full or disabled.
}
function loadEnvironment(){
 clearTimeout(envTimer)
 envRequest?.abort()
 envData=[]
 if(!envEnabled)return
 const controller=envRequest=new AbortController()
 const [x,y]=F.catalog.includes(place)?place.slice(1,3):F.coords[place[6]]
 const longitude=(x>180?x-360:x).toFixed(3),latitude=y.toFixed(3)
 const start=Date.parse(D[0].date+'T00:00Z')/1000
 envTimer=setTimeout(()=>feeds.forEach(async([host,path,fields,days],n)=>{
  const key=envCache+[start,longitude,latitude,host].join('/')
  let cached
  try{cached=JSON.parse(localStorage.getItem(key))}catch{}
  if(cached?.rows && Date.now()-cached.time<3*3600000){
   envData[n]=cached
   renderEnvironment()
   return
  }
  const query=new URLSearchParams({longitude,latitude,hourly:fields.join(','),forecast_days:days,past_days:1,timezone:'GMT',timeformat:'unixtime'})
  const timeout=new AbortController()
  const cancel=()=>timeout.abort()
  controller.signal.addEventListener('abort',cancel)
  const limit=setTimeout(cancel,10000)
  try{
   const response=await fetch('https://'+host+'.open-meteo.com/v1/'+path+'?'+query,
    {signal:timeout.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!response.ok)throw Error()
   const {hourly}=await response.json()
   if(controller.signal.aborted)return
   const rows=Array.from({length:F.days.length*4},(_,j)=>{
    const at=hourly.time.indexOf(start+21600*(j+1))
    return fields.map(f=>{
     const v=hourly[f]?.[at]
     return Number.isFinite(v)&&v>=0?v:null
    })
   })
   envData[n]={rows,time:Date.now()}
   cacheFeed(key,envData[n])
  }catch{
   if(controller.signal.aborted)return
   envData[n]={...cached,failed:true}
  }finally{clearTimeout(limit)}
  renderEnvironment()
 }),180)
}
function environmentValues(j){
 return envEnabled?feeds.flatMap((f,n)=>envData[n]?.rows?.[j]??f[2].map(()=>null)).map(v=>Number.isFinite(v)?v:null):[]
}
function renderEnvironment(){
 document.querySelectorAll('.envFact').forEach(el=>el.remove())
 $('envToggle').textContent=envEnabled?'Disable':'Enable'
 $('envTitle').textContent=envLabel
 $('envParticles').textContent=''
 $('envNote').textContent=envPrompt
 if(!envEnabled)return
 const loading=feeds.some((_,n)=>!envData[n])
 const failed=envData.some(d=>d.failed)
 const [uv,m,aq,pm,pm10]=environmentValues(i*4+1)
 const visibility=v=>v==null?'—':v<1000?round(v)+' m':+(v/1000).toFixed(1)+' km'
 const band=['Good','Fair','Moderate','Poor','Very poor','Extremely poor'][Math.min(5,Math.max(0,Math.ceil(aq/20)-1))]
 $('envTitle').textContent=loading?'Loading UV, visibility & air quality…':
  '12 UTC · UV '+(uv??'—')+' · Visibility '+visibility(m)+' · EU AQI '+(aq==null?'—':aq+' ('+band+')')
 const times=envData.flatMap(d=>d.time?[d.time]:[])
 const stamp=times.length?'Fetched '+new Date(Math.min(...times)).toISOString().slice(0,16).replace('T',' ')+' UTC · ':''
 $('envParticles').textContent=pm!=null||pm10!=null?'PM2.5 '+(pm??'—')+' · PM10 '+(pm10??'—')+' µg/m³':''
 $('envNote').textContent=(failed?'Refresh failed · ':'')+stamp+(aq==null&&!loading?'Air quality unavailable for this time.':'Gaps shown as —')
 document.querySelectorAll('#hours article dl').forEach((dl,j)=>{
  const [u,v,a]=environmentValues(i*4+j)
  const facts=[['UV index',u],['Visibility',visibility(v)],['EU AQI',a]]
  dl.insertAdjacentHTML('beforeend',facts.map(([label,value])=>`<div class="envFact"><dt>${label}</dt><dd>${value??'—'}</dd></div>`).join(''))
 })
}
$('envToggle').onclick=()=>{
 envEnabled=!envEnabled
 localStorage.environment=envEnabled?'on':'off'
 if(!envEnabled)Object.keys(localStorage).filter(k=>k.startsWith(envCache)).forEach(k=>localStorage.removeItem(k))
 if(D){loadEnvironment();renderEnvironment()}
}
