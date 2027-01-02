function route(){
 const id=location.hash.slice(1)
 switchView(id==='forecast'?'report':id==='region'||id==='ensemble'?id:'orb')
}
function syncURL(next){
 if(!D)return
 const id={orb:'globe',region:'region',report:'forecast',ensemble:'ensemble'}[next]
 if(location.hash!=='#'+id)try{history.replaceState(null,'','#'+id)}catch{}
}
addEventListener('hashchange',()=>{if(D)route()})
const round=Math.round,deg=x=>decimal(x.toFixed(1))+'°',mm=x=>x>0&&x<.01?decimal('&lt;0.01 mm'):decimal(x.toFixed(2))+' mm'
const dir=p=>p[3]<.5?tr('Calm'):(hu?['É','ÉÉK','ÉK','KÉK','K','KDK','DK','DDK','D','DDNy','DNy','NyDNy','Ny','NyÉNy','ÉNy','ÉÉNy']:['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'])[round(p[4]/22.5)%16]+' '+round(p[3])+' km/h'
// 1 mm of water yields 1 cm of fresh snow or 1/3 cm at 300 kg/m³.
const depthCm=water=>water==null?null:water/3
const snowNumber=(cm,depth=false)=>cm==null?'—':cm===0?'0':cm<.1?decimal('<0.1'):depth&&cm>=1?String(round(cm)):decimal(cm.toFixed(1))
const snowText=(cm,depth=false)=>cm==null?'—':snowNumber(cm,depth)+' cm'
const paths={
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 auto:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 2a10 10 0 0 0 0 20Z',
 extent:'M9 4H3v5M15 4h6v5M3 15v5h6M21 15v5h-6M8 9h8v6H8z',
 continent:'M3 5h18v14H3zM3 12h18M12 5v14',
 world:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 mixed:'M6 4C5 7 2 10 2 13a4 4 0 0 0 8 0C10 10 7 7 6 4Z M17 6v14m-5-10 10 6m-10 0 10-6',
 snow:'M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M7 19l1-4-4-1M20 10l-4-1 1-4',
 depth:'M3 19h18M3 15q5-4 10-1t8-1M12 2v9M9 5l3-3 3 3M9 8l3 3 3-3',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
 play:'M6 4L20 12 6 20Z',pause:'M8 5v14M16 5v14',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
 wind:'M2 8h11a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2-4M5 16h9a3 3 0 1 1-3 3',
 arrow:'M12 21V3M5 10l7-7 7 7',drop:'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z',
 cloud:'M6 19a4.5 4.5 0 1 1 0-9 6.5 6.5 0 0 1 12.5 0 4.5 4.5 0 1 1 0 9Z',
 temp:'M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0M12 9v9',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M12 1v5m0 12v5M1 12h5m12 0h5 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 expand:'M9 4H4v5M15 4h5v5M9 20H4v-5m11 5h5v-5',
 restore:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6m0-10v.4'
}
const glyph=(name,angle=0)=>`<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path transform="rotate(${angle} 12 12)" d="${paths[name]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',glyph(el.dataset.icon)))
const sky=p=>p[5]>87?tr('Overcast'):p[5]>60?tr('Cloudy'):p[5]>20?tr('Partly cloudy'):tr('Clear')
function icon(p,day=true){
 const cloud=p[5]>20,light=p[5]<=60
 return `<svg class="weather" viewBox="0 0 40 36" aria-hidden="true" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
 ${light?`<g transform="translate(${cloud?'1 0':'5 3'}) scale(1.25)" stroke="${day?'var(--sun)':'var(--blue)'}"><path d="${paths[day?'sun':'moon']}"/></g>`:''}
 ${cloud?`<g transform="translate(2 ${light?3:0}) scale(1.47)" stroke="currentColor">${p[5]>87?'<path d="M10 6a5.6 5.6 0 0 1 10.2 1.4 4 4 0 0 1 2.4 6.7"/>':''}<path fill="var(--panel)" fill-opacity=".92" d="${paths.cloud}"/></g>`:''}
 </svg>`
}
const arrow=p=>p[3]<.5?'':glyph('arrow',p[4]+180)
const duration=d=>Math.floor(d.sun[3]/60)+(hu?' ó ':' h ')+d.sun[3]%60+(hu?' p':' m')
function timeLabel(p){
 const zone=new Intl.DateTimeFormat('en-GB',{timeZone:place[3],timeZoneName:'short'}).formatToParts(mapTimestamp()).find(part=>part.type==='timeZoneName')
 // The map already displays the next UTC date for the midnight sample.
 const offset=mapSlot()===3?(p.shift?'':'−1 day'):p.shift
 return p[0]+' '+zone.value+(offset?' '+tr(offset):'')
}

const dateFormats=new Map()
function local(d,opt={day:'numeric',month:'short'}){
 const key=JSON.stringify(opt)
 if(!dateFormats.has(key))dateFormats.set(key,new Intl.DateTimeFormat(locale(),{...opt,timeZone:'UTC'}))
 return dateFormats.get(key).format(Date.parse(d.date+'T12:00Z'))
}
const make=(content,box='0 0 320 86')=>'<svg viewBox="'+box+'">'+content+'</svg>'
let F,D,lines,all,i=0,L=0,timer,lo,hi,rmax,night
const systemTheme=matchMedia('(prefers-color-scheme: dark)')
const savedTheme=settings.get('theme')
let appearance=['light','dark'].includes(savedTheme)?savedTheme:'auto'
let mode='orb',cloudFlow=true,dragDay=false
const controls=['Temperature','Precipitation','Wind','Cloud cover','Snowfall','Snow depth']
const units=['°C','mm','km/h','%','cm','cm']
const samples=d=>{
 const p=d.points[mapSlot()]
 return [p[1],currentFrame?p[2]:d.rain,p[3],p[5],currentFrame?p[9]:d.snowfall,depthCm(p[10])]
}
const one=x=>decimal(Number(x.toFixed(1)).toFixed(1)).replace('-','−')
const value=(v,j)=>v==null?'—':j===0?one(v):j===1?v>0&&v<.01?decimal('<0.01'):decimal(v.toFixed(2)):j>=4?snowNumber(v,j===5):round(v)
function fitText(){
 for(const id of ['locationName','big']){
  const el=$(id)
  if(!el||!el.parentElement.clientWidth)continue
  el.style.fontSize=''
  const limit=el.parentElement.clientWidth-(id==='locationName'?el.nextElementSibling.offsetWidth+8:3)
  if(el.offsetWidth>limit)el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)*limit/el.offsetWidth+'px'
 }
}
function mini(j){
 const a=D.map(d=>samples(d)[j]),vals=a.filter(Number.isFinite)
 if(!vals.length)return ''
 const min=j===0?Math.min(...vals):0,max=j===3?100:Math.max(...vals),span=Math.max(0.01,max-min)
 const x=n=>4+92*n/(D.length-1),y=t=>24-20*(t-min)/span
 const cursor='<path d="M'+x(i)+' 0 V28" stroke="currentColor" opacity=".36" stroke-dasharray="2 2"/>'
 const t=a.map((v,n)=>v==null?'':(a[n-1]==null?'M':'L')+x(n)+' '+y(v)).join(' ')
 let bars=''
 if(j===1||j===4)bars=a.map((v,n)=>v==null?'':'<path d="M'+x(n)+' 24 V'+y(v)+'" stroke="currentColor" stroke-width="3"/>').join('')
 return '<svg viewBox="0 0 100 28" aria-hidden="true">'+cursor+(bars?bars+'<path d="M4 24 H96" stroke="currentColor" opacity=".3"/>':'<path d="'+t+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>')+(a[i]==null?'':'<circle cx="'+x(i)+'" cy="'+y(a[i])+'" r="4" fill="currentColor" stroke="var(--paper)" stroke-width="1.6"/>')+'</svg>'
}
// Samples end at +6, +12, … +360 hours. Ties go to the later sample.
const sixHours=21600000
function nearestStep(days,now=Date.now()){
 const start=Date.parse(days[0].date+'T00:00Z')
 return clamp(Math.round((now-start)/sixHours)-1,0,days.length*4-1)
}
let currentFrame=null,lastFrame=null,following=true
const pendingSteps=new Set()
const mapSlot=()=>currentFrame?currentFrame.step%4:1
const mapTimestamp=()=>Date.parse(D[i].date+'T00:00Z')+(mapSlot()+1)*sixHours
const mapUTC=()=>['06','12','18','00'][mapSlot()]+' UTC'
const mapKey=()=>currentFrame?'step'+currentFrame.step:(dailyFallback?'fallback':'day')+i
const dailyMaps=new Map()
const loadingMaps=new Map()
const mapView=()=>mode==='orb'||mode==='region'
const activeMap=()=>currentFrame?(lastFrame?.step===currentFrame.step?lastFrame:null):dailyMaps.get(i)
let dailyFallback=false
const atlas=document.querySelector('.atlas')
function mapStatus(message=''){
 atlas.classList.toggle('waiting',!!message)
 $('mapStatus').textContent=message
}
function unpackMap(data){
 const wind=decodeBytes(data.globe)
 if(data.cycle!==F.cycle||wind.length!==3*plane||data.maps?.length!==3||data.half?.length!==2)throw Error('Incomplete or outdated map')
 return {wind,maps:data.maps,half:data.half}
}
function dailyURL(index){
 return 'frames/day-'+String(index+1).padStart(2,'0')+'.gz?cycle='+F.cycle
}
async function loadDay(index){
 if(dailyMaps.has(index))return
 if(loadingMaps.has(index))return loadingMaps.get(index)
 const request=loadSnapshot(dailyURL(index),data=>{
  if(data.date!==F.days[index].date)throw Error('Incorrect map date')
  return unpackMap(data)
 }).then(map=>dailyMaps.set(index,map)).finally(()=>loadingMaps.delete(index))
 loadingMaps.set(index,request)
 return request
}
function requestDay(index){
 loadDay(index).then(()=>{
  if(i===index&&!currentFrame&&mapView())draw()
 }).catch(error=>{
  if(i!==index||currentFrame||!mapView())return
  stop()
  mapStatus(hu?'A térkép nem érhető el. Válaszd újra a napot.':'Map unavailable. Select the day to retry.')
  console.warn(error)
 })
}
function mapDate(){
 return new Date(mapTimestamp()).toLocaleDateString(locale(),{timeZone:'UTC',day:'numeric',month:'short'})
}
function syncToday(){
 if(!D)return
 const index=Math.floor(nearestStep(D)/4)
 for(const id of ['today','regionNow']){
  const control=$(id)
  control.disabled=false
  control.title=tr('Nearest six-hour forecast (T)')
  control.setAttribute('aria-pressed',following&&!!currentFrame)
 }
 for(const [j,button] of Array.from($('daylist').children).entries()){
  if(index===j)button.setAttribute('aria-current','date')
  else button.removeAttribute('aria-current')
 }
}
async function requestFrame(step){
 if(pendingSteps.has(step))return
 pendingSteps.add(step)
 try{
  const lead=(step+1)*6
  const data=await loadSnapshot('frames/'+String(lead).padStart(3,'0')+'.gz?cycle='+F.cycle,data=>{
   if(data.lead!==lead)throw Error('Incorrect map lead')
   return {...unpackMap(data),step}
  })
  if(currentFrame?.step!==step)return
  lastFrame=data
  draw()
 }catch(err){
  if(currentFrame?.step!==step||!mapView())return
  console.warn('Six-hour map unavailable, using daily overview',err)
  stop()
  selectMap(i,null,following,true)
 }finally{
  pendingSteps.delete(step)
 }
}
function selectMap(day,slot,auto=false,fallback=false){
 following=auto
 dailyFallback=fallback
 currentFrame=slot===null?null:{step:day*4+slot}
 syncToday()
 show(day)
}
function followClock(){
 if(!D||!following||!mapView()||document.hidden)return
 const step=nearestStep(D)
 if(currentFrame?.step!==step)selectMap(Math.floor(step/4),step%4,true)
}
function returnToday(){
 if(!D)return
 stop()
 following=true
 syncToday()
 followClock()
}
function advance(delta){
 if(mapView()&&currentFrame){
  const count=D.length*4,step=(currentFrame.step+delta+count)%count
  selectMap(Math.floor(step/4),step%4)
 }else if(mapView())selectMap((i+delta+D.length)%D.length,null)
 else pickReport(i+delta)
}
function pickReport(day){
 selectMap((day+D.length)%D.length,sampleHour)
}
function updateEdges(){
 const strip=$('spine')
 strip.classList.toggle('earlier',strip.scrollLeft>1)
 strip.classList.toggle('later',strip.scrollLeft+strip.clientWidth<strip.scrollWidth-1)
}
function revealDay(){
 const list=$('spine'),button=$('daylist').children[i]
 if(mode!=='orb'||!compactDays.matches||!button||!list.clientWidth||list.scrollWidth<=list.clientWidth)return
 const left=button.offsetLeft-list.scrollLeft
 if(left<0||left+button.offsetWidth>list.clientWidth){
  list.scrollLeft=button.offsetLeft+(button.offsetWidth-list.clientWidth)/2
 }
}
let lastDays
// Total precipitation and snowfall water equivalent share the same six-hour window.
function temperatureCondition(p){
 if(p[2]>=.1){
  const fraction=p[9]==null?null:p[9]/p[2]
  const label=fraction==null?'Precipitation':fraction>=.8?'Snowfall':fraction<=.2?'Rain':'Rain and snow'
  const symbol=label==='Snowfall'?'snow':label==='Rain and snow'?'mixed':'drop'
  return '<span class="wetSymbol">'+glyph(symbol)+'</span>'+tr(label)+'<small>'+(hu?'6 óra':'6 h')+'</small>'
 }
 return icon(p,p.light)+(p.light&&p[5]<=20?tr('Sunny'):sky(p))
}
function instrument(d,p){
 const v=samples(d),num=value(v[L],L)
 positionMark($('stationMark'),v[L],placeName(place))
 $('coords').textContent=formatCoords(place[1],place[2])
 $('date').textContent=mapDate()+(!currentFrame&&(L===1||L===4)?' · 00–00 UTC':' · '+mapUTC()+' / '+timeLabel(p))
 $('reading').innerHTML='<span id="big">'+num+(v[L]==null?'':'<sup>'+units[L]+'</sup>')+'</span>'
 $('condition').innerHTML=L===0?temperatureCondition(p):['', currentFrame?tr('6 h precipitation'):tr('Daily precipitation'),(p[3]<.5?tr('Calm'):dir(p).split(' ')[0]+(hu?'-i szél':' wind')),sky(p),currentFrame?tr('Est. 6 h snowfall'):tr('Est. daily snowfall'),tr('Est. snow depth')][L]
 $('extra').innerHTML='<span>RH '+humidity(p)+'</span><span>'+round(p[6])+' hPa</span><span>'+dir(p).split(' ')[0]+' '+arrow(p)+'</span>'
 Array.from($('tabs').children).forEach((el,j)=>{
  el.setAttribute('aria-pressed',j===L)
  el.setAttribute('aria-label',tr(controls[j]))
  el.title=tr(controls[j])+(j===1||j===4?(currentFrame?' · 6 h':(hu?' · UTC szerinti nap':' · UTC day')):' · '+mapUTC())+(j>=4?(hu?' · becslés':' · estimated'):'')
  el.innerHTML='<span>'+tr(controls[j])+'</span>'+mini(j)+'<b>'+value(v[j],j)+(v[j]==null?'':' <small>'+units[j]+'</small>')+'</b>'
 })
 if(D!==lastDays){
  lastDays=D
  $('daylist').replaceChildren()
  D.forEach((day,j)=>{
   const a=day.points.map(p=>p[1]),el=document.createElement('button')
   const low=one(Math.min(...a)),high=one(Math.max(...a))
   el.innerHTML='<span>'+local(day,{weekday:'short'})+' <b>'+day.date.slice(8)+'</b></span><span><i>'+low+'</i><em> / </em><i>'+high+'</i></span>'
   el.setAttribute('aria-label',local(day)+' · '+low+(hu?' – ':' to ')+high+' °C')
   el.onclick=()=>pick(j)
   el.title=local(day,{weekday:'short',day:'numeric',month:'short'})+' UTC · '+low+' / '+high+' °C'
   $('daylist').append(el)
  })
  syncToday()
 }
 $('dateNumber').textContent=d.date.slice(8)
 $('weekday').textContent=local(d,{weekday:'long'})
 $('calendarMonth').textContent=local(d,{month:'short',year:'numeric'})+' · UTC'
 Array.from($('daylist').children).forEach((el,j)=>{
  el.setAttribute('aria-pressed',i===j)
  el.tabIndex=i===j?0:-1
 })
 revealDay()
 fitText();chronograph()
}
function canvasSize(el,r=2){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return null
 if(el.width!==round(w*r)||el.height!==round(h*r)){el.width=round(w*r);el.height=round(h*r)}
 const c=el.getContext('2d')
 c.setTransform(el.width/w,0,0,el.height/h,0,0);c.clearRect(0,0,w,h)
 return [c,w,h]
}
function chronograph(){
 if(!D)return
 const setup=canvasSize($('trace'))
 if(!setup)return
 const [c,w,h]=setup,mobile=horizontalDays(),step=(mobile?w:h)/D.length
 const globeView=mode==='orb'
 const ink=night?'#f3f5ff':'#181b23',neon=night?'#e1ff29':'#435e00'
 const X=t=>6+(mobile?h-12:w-12)*(t-lo)/(hi-lo)
 const Y=t=>t*step
 if(globeView){
  // The range under each day's trace is the min/max of its four samples.
  D.forEach((day,j)=>{
   const temps=day.points.map(p=>p[1])
   const low=X(Math.min(...temps)),high=X(Math.max(...temps))
   const center=Y(j+.5)
   c.fillStyle=j===i?(mobile?(night?'#deff2b24':'#47640020'):'#0002'):(night?'#bac8ff24':'#34456722')
   if(mobile){
    if(j===i)c.fillRect(j*step,0,step,h)
    c.fillStyle=night?'#bac8ff24':'#34456722'
    c.fillRect(center-step*.24,h-high,step*.48,Math.max(1,high-low))
   }else c.fillRect(low,center-step*.21,Math.max(1,high-low),step*.42)
  })
 }
 if(mobile&&!globeView){
  c.font='500 10px Plex,monospace';c.fillStyle=night?'#ced4df':'#37405c'
  c.fillText(hi+'°',1,10);c.fillText(lo+'°',1,h-2)
 }
 const xy=(x,y)=>mobile?[y,h-x]:[x,y]
 $('domain').innerHTML=[lo,hi].map(x=>'<b>'+x+'°</b>').join('')
 c.lineWidth=.8
 c.strokeStyle=night?'#5c606d':'#adaeb5';c.setLineDash([1,4])
 for(let n=0;n<=4;n++){
  c.beginPath();const x=X(lo+n*(hi-lo)/4)
  c.moveTo(...xy(x,0));c.lineTo(...xy(x,Y(D.length)));c.stroke()
 }
 c.setLineDash([])
 c.lineWidth=1.6;c.lineJoin='round';c.lineCap='round'
 const trace=new Path2D()
 all.forEach((p,j)=>trace[j?'lineTo':'moveTo'](...xy(X(p[1]),Y((j+1)/4))))
 c.strokeStyle=ink;c.stroke(trace)
 if(globeView&&!mobile){
  c.save();c.beginPath();c.rect(0,i*step,w,step);c.clip()
  c.strokeStyle=night?'#080a11':'#fff';c.lineWidth=2;c.stroke(trace);c.restore()
 }
 const x=X(D[i].points[mapSlot()][1]),y=clamp(Y(i+(mapSlot()+1)/4),6,(mobile?w:h)-6)
 c.beginPath()
 c.fillStyle=globeView&&!mobile?(night?'#050609':'#fff'):neon
 c.strokeStyle=globeView&&!mobile?neon:(night?'#10131b':'white')
 c.lineWidth=1.5
 c.arc(mobile?y:x,mobile?h-x:y,4.6,0,2*Math.PI);c.fill();c.stroke()
}
function switchView(next){
 if(next==='ensemble'&&mode!=='ensemble'){
  const selected=D&&(mode==='report'||!following||currentFrame)
  ENS.enter(selected?Date.parse(D[i].date+'T00:00Z')+((mode==='report'?sampleHour:mapSlot())+1)*sixHours:Date.now())
 }
 if(next==='report'&&mapView()&&currentFrame)sampleHour=mapSlot()
 $('ensView').hidden=next!=='ensemble'
 $('run').textContent=next==='ensemble'?'…':$('cycle').textContent
 stop();mode=next;syncURL(next)
 layout.dataset.mode=next
 $('probeMark').hidden=true
 if(D)positionMark($('stationMark'),samples(D[i])[L],placeName(place))
 const transport=document.querySelector('.transport')
 if(next==='report')document.querySelector('.trend .nav').append(transport)
 else document.querySelector('.timeplot').append(transport)
 document.body.classList.toggle('detail',next==='report')
 for(const id of ['orb','region','report','ensemble'])$(id).setAttribute('aria-pressed',id===next)
 if(next!=='region')expand(false)
 if(next!=='orb')cancelAnimationFrame(loop)
 window.scrollTo(0,0)
 if(!D)return
 show(i)
 updateSolarClock()
}
const compactDays=matchMedia('(max-width:999px)')
const horizontalDays=()=>mode==='region'||compactDays.matches
function wire(){
 $('today').onclick=$('regionNow').onclick=returnToday
 Array.from($('mapHours').querySelectorAll('button')).forEach((button,j)=>{
  button.onclick=()=>{stop();selectMap(i,j===0?null:j-1)}
 })
 $('spine').onscroll=updateEdges

 const label=document.createElement('span');label.id='mobileDate';$('play').before(label)
 const el=$('spine')
 const move=e=>{
  const box=$('daylist').getBoundingClientRect()
  const t=horizontalDays()?(e.clientX-box.left)/box.width:(e.clientY-box.top)/box.height
  const day=clamp(Math.floor(t*D.length),0,D.length-1)
  if(i!==day||following)pick(day);else stop()
 }
 el.onpointerdown=e=>{
  if(e.button!==0||!D||!e.isPrimary)return
  // Leave native scrolling and taps to the phone's date strip.
  if(mode==='orb'&&compactDays.matches&&e.target.closest('button'))return
  el.setPointerCapture(e.pointerId);dragDay=true;move(e)
 }
 el.onpointermove=e=>{if(dragDay)move(e)}
 el.onpointercancel=el.onlostpointercapture=el.onpointerup=()=>{if(dragDay){dragDay=false;draw()}}
 for(const n of ['orb','region','report','ensemble'])$(n).onclick=()=>switchView(n)
 $('more').onclick=()=>switchView('report')
 $('change').onclick=openPicker
 document.addEventListener('keydown',e=>{
  if(!D||$('picker').open||$('about').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(mode==='ensemble')return
  if(mode!=='report'&&e.key.toLowerCase()==='t'){
   e.preventDefault();returnToday()
   if($('daylist').contains(e.target))$('daylist').children[i].focus({preventScroll:true})
   return
  }
  if(e.target.closest('.choice')||['graph','map','earth','grip'].includes(e.target.id))return
  if(mode!=='report'&&$('daylist').contains(e.target)){
   const n={Home:0,End:D.length-1,ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-1,ArrowDown:i+1}[e.key]
   if(n!=null){
    e.preventDefault();pick(clamp(n,0,D.length-1))
    $('daylist').children[i].focus({preventScroll:true})
   }
   return
  }
  const delta={ArrowDown:1,ArrowUp:-1,ArrowRight:1,ArrowLeft:-1}[e.key]
  if(mapView()&&delta){
   e.preventDefault()
   const button=$(delta<0?'back':'forward')
   if(!button.disabled)button.click()
  }
 })
 new ResizeObserver(()=>{fitText();chronograph()}).observe($('summary'))
 const redrawCalendar=new ResizeObserver(()=>{chronograph();revealDay();updateEdges();fitText()})
 redrawCalendar.observe($('trace'))
 redrawCalendar.observe($('spine'))
 wireReport();wireMap();setupGlobe();ENS.wire()
}
function setupChoice(id,select){
 const trigger=$(id),root=trigger.parentElement,panel=$(trigger.getAttribute('aria-controls'))
 const buttons=Array.from(panel.querySelectorAll('button'))
 function toggle(open){
  panel.hidden=!open
  trigger.setAttribute('aria-expanded',open)
  if(open)(panel.querySelector('[aria-pressed=true]')||buttons[0]).focus({preventScroll:true})
 }
 trigger.onclick=()=>toggle(panel.hidden)
 for(const b of buttons)b.onclick=()=>{
  toggle(false)
  select(b)
  trigger.focus({preventScroll:true})
 }
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!root.contains(e.target))toggle(false)})
 // Safari can blur the focused option before a button click without focusing its target.
 document.addEventListener('focusin',e=>{if(!panel.hidden&&!root.contains(e.target))toggle(false)})
 root.onkeydown=e=>{
  if(e.key==='Escape'){toggle(false);trigger.focus();return}
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
  e.preventDefault()
  if(panel.hidden){toggle(true);return}
  const j=buttons.indexOf(document.activeElement)
  buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(j+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
 }
}
function theme(redraw=true){
 night=appearance==='auto'?systemTheme.matches:appearance==='dark'
 document.querySelector('meta[name=theme-color]').content=night?'#050609':'#eff1ef'
 document.body.classList.toggle('light',!night)
 for(const b of $('themes').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.theme===appearance)
 $('theme').title=tr('Appearance')+' · '+tr(appearance[0].toUpperCase()+appearance.slice(1))
 $('theme').setAttribute('aria-label',$('theme').title)
 $('theme').innerHTML=glyph(appearance==='auto'?'auto':night?'moon':'sun')
 if(redraw&&D&&mode==='ensemble')return ENS.draw()
 if(redraw&&D){if(mode==='report'){renderDial();plot()}else{chronograph();draw()}}
}
theme()
setupChoice('language',button=>{
 const language=button.dataset.language
 if(language===document.documentElement.lang)return
 hu=language==='hu'
 settings.set('weatherLanguage',language)
 translatePage()
 document.dispatchEvent(new Event('languagechange'))
 dateFormats.clear()
 theme(false)
 if(!D)return
 stop()
 renderRun()
 locationLabels(place)
 $('localArea').textContent=placeName(place)
 setArea(mapArea,true)
 expand(layout.classList.contains('wide'))
 updateChartLabels()
 layerKey=lastDays=renderedDay=chartCache=null
 buildDays()
 show(i)
 updateSolarClock()
 renderEnvironment()
})
setupChoice('theme',b=>{appearance=b.dataset.theme;settings.set('theme',appearance);theme()})
systemTheme.addEventListener('change',()=>{if(appearance==='auto')theme()})
$('info').onclick=()=>{stop();$('about').showModal();$('about').scrollTop=0}
$('closeAbout').onclick=()=>$('about').close()
let solarTimer
function updateSolarClock(){
 syncToday()
 clearTimeout(solarTimer)
 if(!place||document.hidden)return
 updateFreshness()
 const now=Date.now(),[,x,y,timeZone]=place
 solarTimer=setTimeout(updateSolarClock,60000-now%60000+20)
 if(mode==='ensemble'){ENS.freshness();return}
 if(mode!=='report'){followClock();return}
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',
  day:'2-digit',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 const parts=Object.fromEntries(fmt.formatToParts(now).map(p=>[p.type,p.value]))
 // Origin is 00 UTC on the local calendar date, not local midnight.
 const origin=Date.UTC(+parts.year,parts.month-1,+parts.day)
 const day=(origin-Date.parse(F.days[0].date+'T00:00Z'))/86400000
 const elapsed=(now-origin)/60000
 const offset=parts.hour*60+Number(parts.minute)-Math.floor(elapsed)
 const label=tr('Now')+' '+parts.hour+':'+parts.minute
 $('solarNow').textContent=label
 $('suntext').textContent=new Date(now).toLocaleDateString(locale(),{timeZone,day:'numeric',month:'short'})
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 const sun=solarDay(day,x,y,m=>clock.format(origin+m*60000),offset)
 // Resolve each local midnight independently on clock-change days.
 function midnight(target){
  let lo=target-960,hi=target+960
  while(hi-lo>1){
   const mid=Math.floor((lo+hi)/2)
   const d=Object.fromEntries(fmt.formatToParts(origin+mid*60000).map(p=>[p.type,+p.value]))
   if(Date.UTC(d.year,d.month-1,d.day)<origin+target*60000)lo=mid
   else hi=mid
  }
  return hi
 }
 const start=midnight(0),end=midnight(1440),base=(day+1)*1440
 if(!sun||base+start<10||base+end>=(F.directions.length-1)*10){
  $('sun').textContent=tr('Daylight data unavailable for today.')
  $('sun').title=''
  $('sun').removeAttribute('aria-label')
  return
 }
 const daylight=sun[6](elapsed)
 $('solarNow').innerHTML=glyph(daylight?'sun':'moon')+label
 $('solarNow').classList.toggle('afterDark',!daylight)
 $('suntext').textContent+=' · '+Math.floor(sun[3]/60)+(hu?' ó ':'h ')+sun[3]%60+(hu?' p':'m')
 if($('sun').clientWidth)sunPlot(sun,daylight,elapsed,start,end)
}
document.addEventListener('visibilitychange',updateSolarClock)
window.addEventListener('pageshow',updateSolarClock)
function sunPlot(sun,daylight,now,start,end){
 const el=$('sun'),w=el.clientWidth,h=78,horizon=39
 const x=m=>9+(w-18)*(m-start)/(end-start)
 // Schematic height compresses deep night. Zero matches the sunrise threshold.
 const y=m=>horizon-31*Math.tanh((sun[4](m)+.833)/24)
 const cx=x(now),cy=y(now),noon=x(sun[5])
 const path=Array.from({length:241},(_,j)=>{
  const m=start+(end-start)*j/240
  return x(m).toFixed(2)+','+y(m).toFixed(2)
 }).join(' ')
 const events=['Sunrise','Solar noon','Sunset'].map(tr)
 const polar=sun[3]===0?tr('Polar night'):sun[3]===1440?tr('Midnight sun'):''
 const ticks=Array.from({length:Math.round((end-start)/60)+1},(_,j)=>
  `M${x(start+j*60)} ${horizon}v${j%6===0?5:2}`).join('')
 el.innerHTML=make(`<defs>
 <clipPath id="aboveHorizon"><rect width="${w}" height="${horizon}"/></clipPath>
 </defs>
 <path d="M0 ${horizon}H${w} ${ticks}" stroke="var(--rule)"/>
 <path d="M${noon} 0V${h}" stroke="var(--rule)" stroke-dasharray="2 3"/>
 <polyline points="${path}" fill="none" stroke="var(--muted)" stroke-width="1.4"/>
 <g clip-path="url(#aboveHorizon)">
 <polygon points="9,${horizon} ${path} ${w-9},${horizon}" fill="var(--focus)"/>
 <polyline points="${path}" fill="none" stroke="var(--ink)" stroke-width="1.8"/>
 </g>
 <path d="M${cx} 0V${h}" stroke="var(--accent)" opacity=".55"/>
 <circle cx="${cx}" cy="${cy}" r="5" fill="var(--accent)" stroke="var(--paper)" stroke-width="2"/>`, '0 0 '+w+' '+h)+
 '<div class="solarEvents">'+events.map((name,j)=>`<span>${name}<b>${sun[j]}</b></span>`).join('')+'</div>'
 el.title=polar||events.map((name,j)=>name+' '+sun[j]).join(' · ')
 el.setAttribute('aria-label',hu?el.title+' · Helyi éjféltől éjfélig · A Nap jelenleg a horizont '+(daylight?'felett':'alatt')+' van':el.title+' · Local midnight to midnight · Sun currently '+(daylight?'above':'below')+' the horizon')
}
function windPlot(p){
 $('windtext').textContent=dir(p)+' · 12 UTC'
 const peak=Math.max(1,...D.map(v=>v.points[1][3]))
 if(!$('wind').childElementCount){
  D.forEach((v,j)=>{
   const q=v.points[1],button=document.createElement('button')
   button.title=local(v)+' · '+dir(q)+(hu?' · A nyíl a szél haladási irányát mutatja':' · arrow shows flow')
   button.setAttribute('aria-label',button.title)
   button.innerHTML=(arrow(q)||'<span class="calm">–</span>')+'<i><em style="height:'+round(100*q[3]/peak)+'%"></em></i>'+v.date.slice(8)
   button.onclick=()=>pick(j)
   $('wind').append(button)
  })
 }
 Array.from($('wind').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
}
function decodeBytes(encoded){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded)
 const raw=atob(encoded),bytes=new Uint8Array(raw.length)
 for(let k=0;k<raw.length;k++)bytes[k]=raw.charCodeAt(k)
 return bytes
}
const dataCache='weather-lab-forecasts-v1'
async function decodeSnapshot(blob){
 const [magic]=new Uint8Array(await blob.slice(0,1).arrayBuffer())
 if(magic!==31)return JSON.parse(await blob.text())
 return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
// Only store files after checking the cycle, time and payload. The first
// visit is not yet controlled by the service worker.
async function loadSnapshot(url,validate){
 let cache
 try{cache=await caches.open(dataCache)}catch{}
 const cached=cache&&await cache.match(url).catch(()=>null)
 if(cached&&url.includes('?cycle=')){
  try{return validate(await decodeSnapshot(await cached.blob()))}catch{await cache.delete(url).catch(()=>{})}
 }
 try{
  const res=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout?.(45000)})
  if(!res.ok)throw Error('Missing '+url)
  const blob=await res.blob()
  const result=validate(await decodeSnapshot(blob))
  if(cache){
   try{
    await cache.put(url,new Response(blob))
    if(url==='core.gz'){
     // Drop obsolete map files only after saving a usable new forecast.
     for(const request of await cache.keys()){
      const cycle=new URL(request.url).searchParams.get('cycle')
      if(cycle&&cycle<result.cycle)await cache.delete(request)
     }
    }
   }catch{}
  }
  return result
 }catch(error){
  if(!cached||cached.bodyUsed)throw error
  return validate(await decodeSnapshot(await cached.blob()))
 }
}
function unpackCore(data){
 if(!/^\d{8}00$/.test(data.cycle)||!data.days?.length||!data.catalog?.length||!data.coords?.length)throw Error('Missing forecast')
 const series=decodeBytes(data.series),snow=decodeBytes(data.snow)
 const count=data.coords.length*data.days.length*4
 if(series.length!==count*16||snow.length!==count*4)throw Error('Incomplete location data')
 packed=new DataView(series.buffer)
 snowPacked=new DataView(snow.buffer)
 delete data.series
 delete data.snow
 return data
}
async function saveOffline(){
 const button=$('saveOffline')
 button.disabled=true
 try{
  if(!navigator.serviceWorker?.controller)throw Error('Offline storage unavailable')
  const cache=await caches.open(dataCache)
  const saved=await cache.match('core.gz')
  if(!saved||(await decodeSnapshot(await saved.blob())).cycle!==F.cycle)throw Error('Missing saved forecast')
  for(let j=0;j<F.days.length;j++){
   button.textContent=(hu?'Mentés… ':'Saving… ')+(j+1)+' / '+F.days.length
   await loadDay(j)
   if(!await cache.match(dailyURL(j)))throw Error('Map storage unavailable')
  }
  button.textContent=hu?'Mind a 15 napi térkép mentve':'All 15 daily maps saved'
 }catch{
  button.textContent=hu?'Sikertelen mentés · Újra':'Could not save maps · Retry'
  button.disabled=false
 }
}
$('saveOffline').onclick=saveOffline
const budapestClock=new Intl.DateTimeFormat('sv-SE',{
 timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
})
function updateFreshness(now=new Date()){
 const parts=Object.fromEntries(budapestClock.formatToParts(now).map(p=>[p.type,p.value]))
 const day=parts.year+'-'+parts.month+'-'+parts.day
 const cutoff=(parts.hour+parts.minute)>='1030'?day:new Date(Date.parse(day+'T00:00Z')-86400000).toISOString().slice(0,10)
 const notice=$('delayNotice')
 notice.hidden=mode==='ensemble'||F.days[0].date>=cutoff
 if(!notice.hidden)notice.textContent=(hu?'A frissítés késik. A megjelenített futás ideje: ':'Update delayed. Showing the run from ')+$('cycle').textContent
}
function renderRun(){
 const first=F.days[0],last=F.days.at(-1),count=F.days.length
 const run=local(first,{day:'numeric',month:'short',year:'numeric'})+' · '+F.cycle.slice(8)+' UTC'
 $('run').textContent=$('cycle').textContent=run
 updateFreshness()
 const span=first.date.slice(0,7)!==last.date.slice(0,7)
 document.querySelector('.month h2').textContent=span?local(first,{month:'short'})+'–'+local(last,{month:'short'}):local(first,{month:'long'})
 document.querySelector('.month span').textContent=first.date.slice(0,4)
 $('spine').style.setProperty('--days',count)
 $('sampleCount').textContent=count*4+(hu?' időpont / 6 óra / UTC':' samples / 6 h / UTC')
 $('graph').setAttribute('aria-valuemax',count*4)
}
async function init(){
 const [snapshot,boundaries]=await Promise.all([loadSnapshot('core.gz',unpackCore),fetch('lines.json').then(r=>r.json())])
 F=snapshot;lines=boundaries
 renderRun()
 wire()
 setupLocations()
 Array.from($('tabs').children).forEach((el,k)=>el.onclick=()=>{L=k;instrument(D[i],D[i].points[mapSlot()]);draw()})
 setupMap()
 new ResizeObserver(updateSolarClock).observe($('sun'))
 new ResizeObserver(plot).observe($('graph'))
 new ResizeObserver(renderDial).observe($('clockFace'))
 $('play').disabled=false
 stop()
 $('play').onclick=()=>{
  if(timer)return stop()
  timer=setInterval(()=>{if(mode==='report'||activeMap())advance(1)},1500)
  $('play').innerHTML=glyph('pause')
  $('play').setAttribute('aria-label',tr('Pause forecast'))
  $('play').setAttribute('aria-pressed',true)
  advance(1)
 }
 $('download').onclick=()=>{
  const header='validUTC,tempC,precip6hMM,windKMH,fromDeg,cloudPercent,mslHpa,dewC,solar6hKWhM2,snowfall6hWaterMM,snowpackWaterMM,estimatedSnowfall6hCM,estimatedSnowDepthCM'+(envEnabled?',uvIndex,visibilityM,europeanAQI,pm2_5ugM3,pm10ugM3':'')
  const start=Date.parse(D[0].date+'T00:00Z')
  const rows=all.map((p,j)=>[new Date(start+21600000*(j+1)).toISOString(),...p.slice(1,9),
   p[9]?.toFixed(4),p[10]?.toFixed(4),p[9]?.toFixed(2),depthCm(p[10])?.toFixed(2),...environmentValues(j)].join(','))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([[header,...rows].join('\n')],{type:'text/csv'}))
  a.download=(F.catalog.includes(place)?place[0]:place[2].toFixed(3)+'_'+place[1].toFixed(3))+'-'+F.cycle+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 i=Math.floor(nearestStep(F.days)/4)
 route()
 selectPlace(startupPlace());syncURL(mode)
}
function buildDays(){
 all=D.flatMap(d=>d.points)
 const minimum=Math.min(...all.map(p=>p[1])),maximum=Math.max(...all.map(p=>p[1]))
 const step=Math.ceil((maximum-minimum+2)/4)
 lo=round((maximum+minimum)/2)-2*step
 hi=lo+4*step
 rmax=Math.max(1,Math.ceil(Math.max(...all.map(p=>p[2]))))

 $('change').textContent=placeName(place)
 $('periodText').textContent=hu?local(D[0],{year:'numeric',month:'short',day:'numeric'})+' – '+local(D.at(-1),{year:'numeric',month:'short',day:'numeric'}):local(D[0])+' — '+local(D.at(-1))+' '+D.at(-1).date.slice(0,4)
 $('wind').replaceChildren()
 $('days').innerHTML=D.map((d,k)=>{
 const p=d.points[1],temps=d.points.map(q=>q[1]),a=Math.min(...temps),b=Math.max(...temps)
 d.rain=d.points.reduce((sum,q)=>sum+q[2],0)
 d.snowfall=d.points.reduce((sum,q)=>sum+q[9],0)
 const offset=(a-lo)*100/(hi-lo),width=Math.max(1,(b-a)*100/(hi-lo))
 return `<tr>
  <td><button>${local(d,{weekday:'short'})} <span>${local(d)}</span></button></td>
  <td>${icon(p)}<span>${sky(p)}</span></td><td>${deg(a)}</td>
  <td class="range"><div><span class="noon" title="12 UTC · ${one(p[1])} °C" style="left:${100*(p[1]-lo)/(hi-lo)}%"></span><i style="margin-left:${offset}%;width:${width}%;background-size:${10000/width}% 100%;background-position:${offset*100/(100-width)}% 0"></i></div></td>
  <td>${deg(b)}</td><td class="${d.rain>=.1?'wet':''}">${mm(d.rain)}</td>
  <td><span class="wind-dir">${arrow(p)}${dir(p)}</span></td><td><span class="secondary-icon">${glyph('cloud')}</span>${round(p[5])}%</td>
  <td>${round(p[6])} hPa</td><td><span class="secondary-icon">${glyph('sun')}</span>${duration(d)}</td>
  <td class="snowCell"><span>${tr('Snowfall')} </span>${snowText(d.snowfall)}</td>
  <td class="snowCell"><span>${tr('Snow depth')} </span>${snowText(depthCm(p[10]),true)}</td></tr>`
 }).join('')
 Array.from($('days').children).forEach((el,k)=>el.onclick=()=>{pick(k);window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})})
}
function stop(){clearInterval(timer);timer=null;$('play').innerHTML=glyph('play');$('play').setAttribute('aria-label',tr('Play forecast'));$('play').setAttribute('aria-pressed',false)}
function pick(k){
 if(!D)return
 stop()
 if(mode==='report')pickReport(k)
 else selectMap((k+D.length)%D.length,currentFrame?mapSlot():null)
}
let renderedDay
function show(k){
 hideReading()
 if(mode==='ensemble')return ENS.show()
 i=(k+D.length)%D.length
 const d=D[i],p=d.points[mapSlot()]
 $('mobileDate').textContent=local(d,{weekday:'short',day:'2-digit',month:'short'})
 const hourly=mapView()&&currentFrame
 $('prev').disabled=i===0
 $('next').disabled=i===D.length-1
 $('back').disabled=hourly?currentFrame.step===0:i===0
 $('forward').disabled=hourly?currentFrame.step===D.length*4-1:i===D.length-1
 $('back').setAttribute('aria-label',hourly?(hu?'Előző 6 óra':'Previous 6 hours'):tr('Previous forecast day'))
 $('forward').setAttribute('aria-label',hourly?(hu?'Következő 6 óra':'Next 6 hours'):tr('Next forecast day'))
 if(mode!=='report'){
  Array.from($('mapHours').querySelectorAll('button')).forEach((button,j)=>{
   button.setAttribute('aria-pressed',j===(currentFrame?mapSlot()+1:0))
  })
  instrument(d,p)
  draw()
  return
 }
 if(renderedDay!==d){
  renderedDay=d
  $('detail').textContent=local(d,{weekday:'short',day:'numeric',month:'short'})
  $('dateDetail').textContent=local(d,{weekday:'long',month:'long',day:'numeric'})
  renderDay(d,d.points[1])
 }
 renderReport()
 plot()
}
function renderDay(d,p){
 $('hours').innerHTML=d.points.map((q,j)=>{
  const facts=[['Snowfall',snowText(q[9])],['Snow depth',snowText(depthCm(q[10]),true)],['Wind',dir(q)],['Humidity',humidity(q)],['Cloud cover',round(q[5])+'%'],['Dew point',deg(q[7])+'C'],['Pressure',round(q[6])+' hPa'],['Solar',decimal(q[8].toFixed(2))+' kWh/m²']]
  return `<article><button class="hourPick" aria-label="${hu?hh(j)+' UTC részletei':'Inspect '+hh(j)+' UTC'}" data-hour="${j}"><time>${q[0]}${q.shift?' <small>'+tr(q.shift)+'</small>':''}</time>${icon(q,q.light)}</button>
  <span class="utc">${["06","12","18","00"][j]}:00 UTC${j===3?' '+tr('+1 day'):''}</span><div class="reading">${deg(q[1])}C</div><div class="condition">${sky(q)}</div>
  <div class="water">${glyph("drop")}${mm(q[2])}</div>
  <dl>${facts.map(([name,value])=>name==='Cloud cover'?cloudRow(j,value):`<div><dt>${tr(name)}</dt><dd>${value}</dd></div>`).join('')}</dl></article>`
 }).join('')
 displayClouds()
 renderEnvironment()
 Array.from($('days').children).forEach((el,j)=>{
  el.classList.toggle('selected',j===i)
  el.querySelector('button').setAttribute('aria-pressed',j===i)
 })
 windPlot(p)
}
function humidity(p){let e=t=>17.625*t/(243.04+t);return Math.min(100,round(100*Math.exp(e(p[7])-e(p[1]))))+'%'}
$('prev').onclick=()=>pick(i-1)
$('next').onclick=()=>pick(i+1)
$('back').onclick=()=>{stop();advance(-1)}
$('forward').onclick=()=>{stop();advance(1)}
const layout=document.querySelector('.layout')
const grip=$('grip')
grip.oninput=()=>layout.style.setProperty('--station',(100-grip.value)+'%')
grip.ondblclick=()=>{grip.value=77;grip.oninput()}
function expand(on){
 layout.classList.toggle('wide',on)
 $('expand').innerHTML=glyph(on?'restore':'expand');$('expand').title=on?tr('Restore map'):tr('Expand map');$('expand').setAttribute('aria-label',$('expand').title)
 $('expand').setAttribute('aria-pressed',on)
}
$('expand').onclick=()=>{
 const on=!layout.classList.contains('wide')
 expand(on)
 document.querySelector('.atlas').scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('picker').open&&layout.classList.contains('wide'))expand(false)})

init().then(()=>{
 try{navigator.serviceWorker?.register('sw.js').catch(console.warn)}catch{}
}).catch(err=>{
 console.error(err)
 $('delayNotice').hidden=false
 $('delayNotice').textContent=$('run').textContent=tr('Forecast unavailable · Reload to retry')
})
// Refresh an open app when a new daily run is available.
async function refresh(){
 if(document.hidden||!F)return
 try{
 const r=await fetch('core.gz',{method:'HEAD',cache:'no-store'})
 if(r.ok && +new Date(r.headers.get('last-modified'))>performance.timeOrigin)location.reload()
 }catch{}
}
document.addEventListener('visibilitychange',refresh)
setInterval(refresh,1800000)

// Use the whole map gutter as the drag axis, independently of the visible grip.
grip.onpointerdown=e=>{
 e.preventDefault()
 grip.setPointerCapture(e.pointerId)
}
grip.onpointermove=e=>{
 if(!grip.hasPointerCapture(e.pointerId))return
 const r=layout.getBoundingClientRect()
 grip.value=100*(e.clientX-r.left+parseFloat(getComputedStyle(layout).columnGap)/2)/r.width
 grip.oninput()
}
