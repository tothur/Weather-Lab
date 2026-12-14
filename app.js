function route(){
 const id=location.hash.slice(1)
 switchView(id==='forecast'?'report':id==='region'?'region':'orb')
}
function syncURL(next){
 if(!D)return
 const id={orb:'globe',region:'region',report:'forecast'}[next]
 if(location.hash!=='#'+id)try{history.replaceState(null,'','#'+id)}catch{}
}
addEventListener('hashchange',()=>{if(D)route()})
const round=Math.round,deg=x=>x.toFixed(1)+'°',mm=x=>x>0&&x<.01?'&lt;0.01 mm':x.toFixed(2)+' mm'
const dir=p=>p[3]<.5?'Calm':['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][round(p[4]/22.5)%16]+' '+round(p[3])+' km/h'
// 1 mm of water yields 1 cm of fresh snow or 1/3 cm at 300 kg/m³.
const depthCm=water=>water==null?null:water/3
const snowNumber=(cm,depth=false)=>cm==null?'—':cm===0?'0':cm<.1?'<0.1':depth&&cm>=1?String(round(cm)):cm.toFixed(1)
const snowText=(cm,depth=false)=>cm==null?'—':snowNumber(cm,depth)+' cm'
const paths={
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
const sky=p=>p[5]>87?'Overcast':p[5]>60?'Cloudy':p[5]>20?'Partly cloudy':'Clear'
function icon(p,day=true){
 const cloud=p[5]>20,light=p[5]<=60
 return `<svg class="weather" viewBox="0 0 40 36" aria-hidden="true" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
 ${light?`<g transform="translate(${cloud?'1 0':'5 3'}) scale(1.25)" stroke="${day?'var(--sun)':'var(--blue)'}"><path d="${paths[day?'sun':'moon']}"/></g>`:''}
 ${cloud?`<g transform="translate(2 ${light?3:0}) scale(1.47)" stroke="currentColor">${p[5]>87?'<path d="M10 6a5.6 5.6 0 0 1 10.2 1.4 4 4 0 0 1 2.4 6.7"/>':''}<path fill="var(--panel)" fill-opacity=".92" d="${paths.cloud}"/></g>`:''}
 </svg>`
}
const arrow=p=>p[3]<.5?'':glyph('arrow',p[4]+180)
const duration=d=>Math.floor(d.sun[3]/60)+' h '+d.sun[3]%60+' m'
const timeLabel=d=>d.points[1][0]+' '+d.tz

const local=(d,opt={day:'numeric',month:'short'})=>new Date(d.date+'T12:00Z').toLocaleDateString('en-GB',{...opt,timeZone:'UTC'})
const make=(content,box='0 0 320 86')=>'<svg viewBox="'+box+'">'+content+'</svg>'
let F,D,lines,all,i=0,L=0,timer,lo,hi,rmax,night=localStorage.theme!=='light'
let mode='orb',weather,cloudFlow=true,dragDay=false
const controls=['Temperature','Precipitation','Wind','Cloud cover','Snowfall','Snow depth']
const units=['°C','mm','km/h','%','cm','cm']
const samples=d=>[d.points[1][1],d.rain,d.points[1][3],d.points[1][5],d.snowfall,depthCm(d.points[1][10])]
const one=x=>Number(x.toFixed(1)).toFixed(1).replace('-','−')
const value=(v,j)=>v==null?'—':j===0?one(v):j===1?v>0&&v<.01?'<0.01':v.toFixed(2):j>=4?snowNumber(v,j===5):round(v)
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
 const t=a.map((v,n)=>v==null?'':(a[n-1]==null?'M':'L')+x(n)+' '+y(v)).join(' ')
 let bars=''
 if(j===1||j===4)bars=a.map((v,n)=>v==null?'':'<path d="M'+x(n)+' 24 V'+y(v)+'" stroke="currentColor" stroke-width="3"/>').join('')
 return '<svg viewBox="0 0 100 28" aria-hidden="true">'+(bars?bars+'<path d="M4 24 H96" stroke="currentColor" opacity=".3"/>':'<path d="'+t+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>')+(a[i]==null?'':'<circle cx="'+x(i)+'" cy="'+y(a[i])+'" r="3" fill="currentColor"/>')+'</svg>'
}
// All map fields are keyed to the UTC calendar, including daily totals.
function dayAnchor(days,now=new Date()){
 const date=now.toISOString().slice(0,10)
 const index=days.findIndex(d=>d.date===date)
 if(index>=0)return {index,label:'Today',current:true}
 const before=date<days[0].date
 return {index:before?0:days.length-1,label:before?'First':'Last',current:false}
}
function syncToday(){
 if(!D)return
 const {index,label,current}=dayAnchor(D)
 const control=$('today')
 control.disabled=false
 control.querySelector('span').textContent=label
 const date=local(D[index])
 control.title=(current?'Today':'Today outside run · '+label+' day')+' · '+date+' UTC (T)'
 control.setAttribute('aria-label',current?'Today':'Go to '+label.toLowerCase()+' available day')
 for(const [j,button] of Array.from($('daylist').children).entries()){
  if(current&&index===j)button.setAttribute('aria-current','date')
  else button.removeAttribute('aria-current')
 }
}
function returnToday(){
 if(!D)return
 pick(dayAnchor(D).index)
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
function instrument(d,p){
 const v=samples(d),num=value(v[L],L)
 $('coords').textContent=formatCoords(place[1],place[2])
 $('date').textContent=local(d,{weekday:'short',day:'2-digit',month:'short'})+(L===1||L===4?' · 00–00 UTC':' · 12 UTC / '+timeLabel(d)+(p.shift?' '+p.shift:''))
 $('reading').innerHTML='<span id="big">'+num+(v[L]==null?'':'<sup>'+units[L]+'</sup>')+'</span>'
 $('condition').innerHTML=[sky(p), 'Daily precipitation',(p[3]<.5?'Calm':dir(p).split(' ')[0]+' wind'),sky(p),'Est. daily snowfall','Est. snow depth'][L]
 $('extra').innerHTML='<span>RH '+humidity(p)+'</span><span>'+round(p[6])+' hPa</span><span>'+dir(p).split(' ')[0]+' '+arrow(p)+'</span>'
 $('change').textContent=place[0]
 $('subDate').textContent=timeLabel(d)+(p.shift?' '+p.shift:'')+' · 12 UTC'
 $('periodText').textContent=local(D[0])+' — '+local(D.at(-1))+ ' '+D.at(-1).date.slice(0,4)
 $('dateDetail').textContent=local(d,{weekday:'long',month:'long',day:'numeric'})
 $('node').textContent=$('gridInfo').textContent
 Array.from($('tabs').children).forEach((el,j)=>{
  el.setAttribute('aria-pressed',j===L)
  el.setAttribute('aria-label',controls[j])
  el.title=controls[j]+(j===1||j===4?' · UTC day':' · 12 UTC')+(j>=4?' · estimated':'')
  el.innerHTML='<span>'+controls[j]+'</span>'+mini(j)+'<b>'+value(v[j],j)+(v[j]==null?'':' <small>'+units[j]+'</small>')+'</b>'
 })
 if(D!==lastDays){
  lastDays=D
  $('daylist').replaceChildren()
  D.forEach((day,j)=>{
   const a=day.points.map(p=>p[1]),el=document.createElement('button')
   const low=one(Math.min(...a)),high=one(Math.max(...a))
   el.innerHTML='<span>'+local(day,{weekday:'short'})+' <b>'+day.date.slice(8)+'</b></span><span><i>'+low+'</i><em> / </em><i>'+high+'</i></span>'
   el.setAttribute('aria-label',local(day)+' · '+low+' to '+high+' °C')
   el.onclick=()=>pick(j)
   el.title=local(day,{weekday:'short',day:'numeric',month:'short'})+' UTC · '+low+' / '+high+' °C'
   $('daylist').append(el)
  })
 }
 $('dateNumber').textContent=d.date.slice(8)
 $('weekday').textContent=local(d,{weekday:'long'})
 $('calendarMonth').textContent=local(d,{month:'short',year:'numeric'})+' · UTC'
 Array.from($('daylist').children).forEach((el,j)=>{
  el.setAttribute('aria-pressed',i===j)
  el.tabIndex=i===j?0:-1
 })
 revealDay()
 $('mobileDate').textContent=local(d,{weekday:'short',day:'2-digit',month:'short'})
 fitText();chronograph();updateSolarClock()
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
 const x=X(D[i].points[1][1]),y=Y(i+.5)
 c.beginPath()
 c.fillStyle=globeView&&!mobile?(night?'#050609':'#fff'):neon
 c.strokeStyle=globeView&&!mobile?neon:(night?'#10131b':'white')
 c.lineWidth=1.5
 c.arc(mobile?y:x,mobile?h-x:y,4.6,0,2*Math.PI);c.fill();c.stroke()
}
function switchView(next){
 stop();mode=next;syncURL(next)
 layout.dataset.mode=next
 const transport=document.querySelector('.transport')
 if(next==='report')document.querySelector('.trend .nav').append(transport)
 else document.querySelector('.timeplot').append(transport)
 document.body.classList.toggle('detail',next==='report')
 for(const id of ['orb','region','report'])$(id).setAttribute('aria-pressed',id===next)
 if(next!=='region')expand(false)
 window.scrollTo(0,0)
 if(!D)return
 fitText();chronograph();revealDay();draw();renderReport();plot();updateSolarClock()
}
const compactDays=matchMedia('(max-width:999px)')
const horizontalDays=()=>mode==='region'||compactDays.matches
function wire(){
 $('today').onclick=returnToday
 $('spine').onscroll=updateEdges

 const label=document.createElement('span');label.id='mobileDate';$('play').before(label)
 const el=$('spine')
 const move=e=>{
  const box=$('daylist').getBoundingClientRect()
  const t=horizontalDays()?(e.clientX-box.left)/box.width:(e.clientY-box.top)/box.height
  const day=clamp(Math.floor(t*D.length),0,D.length-1)
  if(i!==day)pick(day);else stop()
 }
 el.onpointerdown=e=>{
  if(e.button!==0||!D||!e.isPrimary)return
  // Leave native scrolling and taps to the phone's date strip.
  if(mode==='orb'&&compactDays.matches&&e.target.closest('button'))return
  el.setPointerCapture(e.pointerId);dragDay=true;move(e)
 }
 el.onpointermove=e=>{if(dragDay)move(e)}
 el.onpointercancel=el.onlostpointercapture=el.onpointerup=()=>{if(dragDay){dragDay=false;draw()}}
 for(const n of ['orb','region','report'])$(n).onclick=()=>switchView(n)
 $('more').onclick=()=>switchView('report')
 $('change').onclick=openPicker
 document.addEventListener('keydown',e=>{
  if(!D||$('picker').open||$('about').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(mode==='orb'&&e.key.toLowerCase()==='t'){
   e.preventDefault();returnToday()
   if($('daylist').contains(e.target))$('daylist').children[i].focus({preventScroll:true})
   return
  }
  if(['graph','map','earth','scope','grip'].includes(e.target.id))return
  if(mode!=='report'&&$('daylist').contains(e.target)){
   const n={Home:0,End:D.length-1,ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-1,ArrowDown:i+1}[e.key]
   if(n!=null){
    e.preventDefault();pick(clamp(n,0,D.length-1))
    $('daylist').children[i].focus({preventScroll:true})
   }
   return
  }
  const delta={ArrowDown:1,ArrowUp:-1,ArrowRight:1,ArrowLeft:-1}[e.key]
  if(mode!=='report'&&delta){e.preventDefault();pick(clamp(i+delta,0,D.length-1))}
 })
 new ResizeObserver(()=>{fitText();chronograph()}).observe($('summary'))
 const redrawCalendar=new ResizeObserver(()=>{chronograph();revealDay();updateEdges();fitText()})
 redrawCalendar.observe($('trace'))
 redrawCalendar.observe($('spine'))
 wireReport();wireMap();setupGlobe()
}
function theme(){
 document.querySelector('meta[name=theme-color]').content=night?'#050609':'#eff1ef'
 document.body.classList.toggle('light',!night)
 $('theme').setAttribute('aria-pressed',!night)
 $('theme').innerHTML=glyph(night?'sun':'moon')
 const c=$('orbitMark').getContext('2d')
 c.clearRect(0,0,216,144);c.strokeStyle=night?'#e1ff29':'#446000';c.lineWidth=6
 for(let j=0;j<4;j++){c.beginPath();c.ellipse(108,72,100-j*13,36,-.38-j*.08,0,turn);c.stroke()}
 if(D){chronograph();draw();renderReport();plot()}
}
theme()
$('theme').onclick=()=>{night=!night;localStorage.theme=night?'dark':'light';theme()}
$('info').onclick=()=>{stop();$('about').showModal()}
$('closeAbout').onclick=()=>$('about').close()
let solarTimer
function updateSolarClock(){
 if(D&&mode==='report')renderDial()
 syncToday()
 clearTimeout(solarTimer)
 if(!place||document.hidden)return
 const now=Date.now(),[,x,y,timeZone]=place
 solarTimer=setTimeout(updateSolarClock,60000-now%60000+20)
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',
  day:'2-digit',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 const parts=Object.fromEntries(fmt.formatToParts(now).map(p=>[p.type,p.value]))
 // Origin is 00 UTC on the local calendar date, not local midnight.
 const origin=Date.UTC(+parts.year,parts.month-1,+parts.day)
 const day=(origin-Date.parse(F.days[0].date+'T00:00Z'))/86400000
 const elapsed=(now-origin)/60000
 const offset=parts.hour*60+Number(parts.minute)-Math.floor(elapsed)
 const label='Now '+parts.hour+':'+parts.minute
 $('solarNow').textContent=label
 $('suntext').textContent=new Date(now).toLocaleDateString('en-GB',{timeZone,day:'numeric',month:'short'})
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 const sun=solarDay(day,x,y,m=>clock.format(origin+m*60000),offset,elapsed)
 if(!sun){
  $('sun').textContent='Daylight data unavailable for today.'
  $('sun').title=''
  $('sun').removeAttribute('aria-label')
  return
 }
 const daylight=sun[3]>0&&(sun[3]===1440||(sun[5]>=0&&sun[5]<1))
 $('solarNow').innerHTML=glyph(daylight?'sun':'moon')+label
 $('solarNow').classList.toggle('afterDark',!daylight)
 $('suntext').textContent+=' · '+Math.floor(sun[3]/60)+'h '+sun[3]%60+'m'
 sunPlot(sun,daylight)
}
document.addEventListener('visibilitychange',updateSolarClock)
window.addEventListener('pageshow',updateSolarClock)
function sunPlot(sun,daylight){
 const w=$('sun').clientWidth
 const xy=j=>[26+(w-52)*j/80,60-49*Math.max(0,sun[4][j])/Math.max(1,...sun[4])]
 const points=sun[4].map((_,j)=>xy(j)).join(' ')
 const pos=Math.max(0,Math.min(1,sun[5]))*80
 const j=Math.min(79,Math.floor(pos))
 const x=26+(w-52)*pos/80
 const y=xy(j)[1]+(pos-j)*(xy(j+1)[1]-xy(j)[1])
 $('sun').innerHTML=make(`<defs><linearGradient id="sunlight" x2="0" y2="100%"><stop stop-color="#ffbf3e" stop-opacity=".32"/><stop offset="1" stop-color="#ffbf3e" stop-opacity=".02"/></linearGradient></defs>
 <path stroke="var(--line)" d="M0 60H${w}"/>
 <polygon fill="url(#sunlight)" points="${points}"/>
 <path stroke="var(--track)" stroke-dasharray="3 3" d="M${w/2} 11V60"/>
 <polyline fill="none" stroke="var(--sun)" stroke-width="1.8" points="${points}"/>
 <g opacity="${daylight?1:0}"><circle fill="var(--sun)" opacity=".18" cx="${x}" cy="${y}" r="11"/><circle fill="var(--sun)" cx="${x}" cy="${y}" r="6" stroke="var(--panel)" stroke-width="2"/></g>
 ${sun.slice(0,3).map((v,j)=>`<text x="${26+(w-52)*j/2}" y="80" text-anchor="middle">${v}</text>`).join('')}`,'0 0 '+w+' 84')
 $('sun').title=sun[3]===0?'Polar night':sun[3]===1440?'Midnight sun':
  'Sunrise '+sun[0]+' · Solar noon '+sun[1]+' · Sunset '+sun[2]
 $('sun').setAttribute('aria-label',$('sun').title)
}
function windPlot(p){
 $('windtext').textContent=dir(p)+' · 12 UTC'
 const peak=Math.max(1,...D.map(v=>v.points[1][3]))
 if(!$('wind').childElementCount){
  D.forEach((v,j)=>{
   const q=v.points[1],button=document.createElement('button')
   button.title=local(v)+' · '+dir(q)+' · arrow shows flow'
   button.setAttribute('aria-label',button.title)
   button.innerHTML=(arrow(q)||'<span class="calm">–</span>')+'<i><em style="height:'+round(100*q[3]/peak)+'%"></em></i>'+v.date.slice(8)
   button.onclick=()=>pick(j)
   $('wind').append(button)
  })
 }
 Array.from($('wind').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
}
async function init(){
 const res=await fetch('forecast.gz',{cache:'no-store'})
 if(!res.ok)throw Error('Missing forecast')
 const buf=await res.arrayBuffer()
 F=JSON.parse(await new Response(new Uint8Array(buf)[0]===31?new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')):buf).text())
 lines=await (await fetch('lines.json')).json()

 if(!F.globe)throw Error('Missing globe fields')
 const raw=atob(F.globe)
 weather=new Uint8Array(raw.length)
 for(let k=0;k<raw.length;k++)weather[k]=raw.charCodeAt(k)
 delete F.globe
 if(weather.length!==F.days.length*plane*3)throw Error('Incomplete globe fields')
 const first=F.days[0],last=F.days.at(-1),count=F.days.length
 const run=local(first,{day:'numeric',month:'short',year:'numeric'})+' · '+F.cycle.slice(8)+' UTC'
 $('run').textContent=$('cycle').textContent=run
 if(Date.now()-Date.parse(first.date+'T00:00Z')>36*3600000)$('run').prepend('Older run · ')
 const span=first.date.slice(0,7)!==last.date.slice(0,7)
 document.querySelector('.month h2').textContent=span?local(first,{month:'short'})+'–'+local(last,{month:'short'}):local(first,{month:'long'})
 document.querySelector('.month span').textContent=first.date.slice(0,4)
 $('spine').style.setProperty('--days',count)
 $('sampleCount').textContent=count*4+' samples / 6 h / UTC'
 $('graph').setAttribute('aria-valuemax',count*4)
 wire()
 setupLocations()
 Array.from($('tabs').children).forEach((el,k)=>el.onclick=()=>{L=k;instrument(D[i],D[i].points[1]);draw()})
 setupMap()
 new ResizeObserver(updateSolarClock).observe($('sun'))
 new ResizeObserver(plot).observe($('graph'))
 new ResizeObserver(updateSolarClock).observe($('clockFace'))
 $('play').disabled=false
 stop()
 $('play').onclick=()=>{if(timer)stop();else{timer=setInterval(()=>show(i+1),1500);$('play').innerHTML=glyph('pause');$('play').setAttribute('aria-label','Pause forecast');$('play').setAttribute('aria-pressed',true);show(i+1)}}
 $('download').onclick=()=>{
  const header='validUTC,tempC,precip6hMM,windKMH,fromDeg,cloudPercent,mslHpa,dewC,solar6hKWhM2,snowfall6hWaterMM,snowpackWaterMM,estimatedSnowfall6hCM,estimatedSnowDepthCM'+(envEnabled?',uvIndex,visibilityM,europeanAQI,pm2_5ugM3,pm10ugM3':'')
  const start=Date.parse(D[0].date+'T00:00Z')
  const rows=all.map((p,j)=>[new Date(start+21600000*(j+1)).toISOString(),...p.slice(1,9),
   p[9].toFixed(4),p[10]?.toFixed(4),p[9].toFixed(2),depthCm(p[10])?.toFixed(2),...environmentValues(j)].join(','))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([[header,...rows].join('\n')],{type:'text/csv'}))
  a.download=(F.catalog.includes(place)?place[0]:place[2].toFixed(3)+'_'+place[1].toFixed(3))+'-'+F.cycle+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 i=dayAnchor(F.days).index
 selectPlace(F.catalog[0]);route()
}
function buildDays(){
 all=D.flatMap(d=>d.points)
 const minimum=Math.min(...all.map(p=>p[1])),maximum=Math.max(...all.map(p=>p[1]))
 const step=Math.ceil((maximum-minimum+2)/4)
 lo=round((maximum+minimum)/2)-2*step
 hi=lo+4*step
 rmax=Math.max(1,Math.ceil(Math.max(...all.map(p=>p[2]))))

 $('wind').replaceChildren()
 $('days').innerHTML=D.map((d,k)=>{
 const p=d.points[1],temps=d.points.map(q=>q[1]),a=Math.min(...temps),b=Math.max(...temps)
 d.rain=d.points.reduce((sum,q)=>sum+q[2],0)
 d.snowfall=d.points.reduce((sum,q)=>sum+q[9],0)
 const offset=(a-lo)*100/(hi-lo),width=Math.max(1,(b-a)*100/(hi-lo))
 return `<tr>
  <td><button>${local(d,{weekday:'short'})} <span>${local(d)}</span></button></td>
  <td>${icon(p)}<span>${sky(p)}</span></td><td>${deg(a)}</td>
  <td class="range"><div><i style="margin-left:${offset}%;width:${width}%;background-size:${10000/width}% 100%;background-position:${offset*100/(100-width)}% 0"></i></div></td>
  <td>${deg(b)}</td><td class="${d.rain>=.1?'wet':''}">${mm(d.rain)}</td>
  <td><span class="wind-dir">${arrow(p)}${dir(p)}</span></td><td><span class="secondary-icon">${glyph('cloud')}</span>${round(p[5])}%</td>
  <td>${round(p[6])} hPa</td><td><span class="secondary-icon">${glyph('sun')}</span>${duration(d)}</td>
  <td class="snowCell"><span>Snowfall </span>${snowText(d.snowfall)}</td>
  <td class="snowCell"><span>Snow depth </span>${snowText(depthCm(p[10]),true)}</td></tr>`
 }).join('')
 Array.from($('days').children).forEach((el,k)=>el.onclick=()=>{pick(k);window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})})
}
function stop(){clearInterval(timer);timer=null;$('play').innerHTML=glyph('play');$('play').setAttribute('aria-label','Play forecast');$('play').setAttribute('aria-pressed',false)}
function pick(k){if(!D)return;stop();show(k)}
function show(k){
 hideReading()
 i=(k+D.length)%D.length
 const d=D[i],p=d.points[1]
 instrument(d,p)
 $('newSnow').textContent=snowText(d.snowfall)
 $('snowDepth').textContent=snowText(depthCm(p[10]),true)
 $('snowWater').innerHTML='Water equivalent · Snowfall '+mm(d.snowfall)+' · Snowpack '+(p[10]==null?'—':mm(p[10]))
 $('detail').textContent=local(d,{weekday:'short',day:'numeric',month:'short'})
 $('back').disabled=$('prev').disabled=i===0
 $('forward').disabled=$('next').disabled=i===D.length-1
 $('hours').innerHTML=d.points.map((q,j)=>{
  const facts=[['Snowfall',snowText(q[9])],['Snow depth',snowText(depthCm(q[10]),true)],['Wind',dir(q)],['Humidity',humidity(q)],['Cloud cover',round(q[5])+'%'],['Dew point',deg(q[7])+'C'],['Pressure',round(q[6])+' hPa'],['Solar',q[8].toFixed(2)+' kWh/m²']]
  return `<article><button class="hourPick" aria-label="Inspect ${hh(j)} UTC" data-hour="${j}"><time>${q[0]}${q.shift?' <small>'+q.shift+'</small>':''}</time>${icon(q,q.light)}</button>
  <span class="utc">${["06","12","18","00"][j]}:00 UTC${j===3?" +1 day":""}</span><div class="reading">${deg(q[1])}C</div><div class="condition">${sky(q)}</div>
  <div class="water">${glyph("drop")}${mm(q[2])}</div>
  <dl>${facts.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl></article>`
 }).join('')
 renderEnvironment()
 Array.from($('days').children).forEach((el,j)=>{
  el.classList.toggle('selected',j===i)
  el.querySelector('button').setAttribute('aria-pressed',j===i)
 })
 windPlot(p)
 renderReport()
 plot();draw()
}
function humidity(p){let e=t=>17.625*t/(243.04+t);return Math.min(100,round(100*Math.exp(e(p[7])-e(p[1]))))+'%'}
$('back').onclick=$('prev').onclick=()=>pick(i-1)
$('forward').onclick=$('next').onclick=()=>pick(i+1)
const layout=document.querySelector('.layout')
const grip=$('grip')
grip.oninput=()=>layout.style.setProperty('--station',(100-grip.value)+'%')
grip.ondblclick=()=>{grip.value=77;grip.oninput()}
function expand(on){
 layout.classList.toggle('wide',on)
 $('expand').innerHTML=glyph(on?'restore':'expand');$('expand').title=on?'Restore map':'Expand map';$('expand').setAttribute('aria-label',$('expand').title)
 $('expand').setAttribute('aria-pressed',on)
}
$('expand').onclick=()=>{
 const on=!layout.classList.contains('wide')
 expand(on)
 document.querySelector('.atlas').scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('picker').open&&layout.classList.contains('wide'))expand(false)})
init().catch(err=>{console.error(err);$('run').textContent='Forecast unavailable · Reload to retry'})
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js')
// Refresh an open app when a new daily run is available.
async function refresh(){
 if(document.hidden||!F)return
 try{
 const r=await fetch('forecast.gz',{method:'HEAD',cache:'no-store'})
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
