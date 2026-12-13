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
let F,D,lines,all,i=0,L=1,timer,lo,hi,rmax,night=localStorage.theme?localStorage.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches
function theme(){
 document.body.classList.toggle('dark',night)
 document.querySelector('meta[name=theme-color]').content=night?'#161e2c':'#ffffff'
 $('theme').setAttribute('aria-pressed',night)
 $('theme').innerHTML=['sun','moon'].map((name,k)=>`<i class="${k===Number(night)?'active':''}">${glyph(name)}</i>`).join('')
 if(D)draw()
}
theme()
$('theme').onclick=()=>{night=!night;localStorage.theme=night?'dark':'light';theme()}
async function init(){
 const res=await fetch('forecast.gz',{cache:'no-store'})
 if(!res.ok)throw Error('Missing forecast')
 const buf=await res.arrayBuffer()
 F=JSON.parse(await new Response(new Uint8Array(buf)[0]===31?new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')):buf).text())
 lines=await (await fetch('lines.json')).json()
 setupLocations()
 Array.from($('tabs').children).forEach((el,k)=>el.onclick=()=>{L=k;draw()})
 setupMap()
 new ResizeObserver(plot).observe($('graph'))
 new ResizeObserver(updateSolarClock).observe($('sun'))
 $('play').disabled=false
 stop()
 $('play').onclick=()=>{if(timer)stop();else{timer=setInterval(()=>show(i+1),1500);$('play').innerHTML=glyph('pause')+'Pause';$('play').setAttribute('aria-pressed',true);show(i+1)}}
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
 selectPlace(F.catalog[0])
}
function buildDays(){
 all=D.flatMap(d=>d.points)
 const minimum=Math.min(...all.map(p=>p[1])),maximum=Math.max(...all.map(p=>p[1]))
 const step=Math.ceil((maximum-minimum+2)/4)
 lo=round((maximum+minimum)/2)-2*step
 hi=lo+4*step
 rmax=Math.max(1,Math.ceil(Math.max(...all.map(p=>p[2]))))
 $('run').innerHTML='ECMWF AIFS Single 2.0<span>'+local(D[0])+' 00 UTC</span>'
 if(Date.now()-Date.parse(D[0].date+'T00:00Z')>36*3600000)$('run').prepend('Older run · ')
 $('graph').setAttribute('aria-valuemax',D.length)
 $('graph').parentElement.querySelector('h2').textContent=D.length+'-day forecast'
 $('period').textContent=local(D[0])+' – '+local(D.at(-1))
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
function stop(){clearInterval(timer);timer=null;$('play').innerHTML=glyph('play')+'Play';$('play').setAttribute('aria-pressed',false)}
function pick(k){if(!D)return;stop();show(k)}
function show(k){
 hideReading()
 i=k%D.length
 const d=D[i],p=d.points[1]
 $('date').textContent=local({date:d.localDate},{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+timeLabel(d)
 $('summary').style.setProperty('--clouds',p[5]/100)
 $('reading').innerHTML=`<strong>${p[1].toFixed(1)}<sup>°C</sup></strong><small>${icon(p)}${sky(p)}</small>`
 const metrics=[['Wind',dir(p)],['Pressure',round(p[6])+' hPa'],['Humidity',humidity(p)],['Daily precip.',mm(d.rain)]]
 $('metrics').innerHTML=metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')
 $('newSnow').textContent=snowText(d.snowfall)
 $('snowDepth').textContent=snowText(depthCm(p[10]),true)
 $('snowWater').innerHTML='Water equivalent · Snowfall '+mm(d.snowfall)+' · Snowpack '+(p[10]==null?'—':mm(p[10]))
 $('detail').textContent=local(d,{weekday:'short',day:'numeric',month:'short'})
 $('back').disabled=$('prev').disabled=i===0
 $('forward').disabled=$('next').disabled=i===D.length-1
 $('hours').innerHTML=d.points.map((q,j)=>{
  const facts=[['Snowfall',snowText(q[9])],['Snow depth',snowText(depthCm(q[10]),true)],['Wind',dir(q)],['Humidity',humidity(q)],['Cloud cover',round(q[5])+'%'],['Dew point',deg(q[7])+'C'],['Pressure',round(q[6])+' hPa'],['Solar',q[8].toFixed(2)+' kWh/m²']]
  return `<article><div class="row"><time>${q[0]}${q.shift?' <small>'+q.shift+'</small>':''}</time>${icon(q,q.light)}</div>
  <div class="reading">${deg(q[1])}C</div><div class="condition">${sky(q)}</div>
  <div class="water">${glyph("drop")}${mm(q[2])}</div>
  <dl>${facts.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl></article>`
 }).join('')
 renderEnvironment()
 Array.from($('days').children).forEach((el,j)=>{
  el.classList.toggle('selected',j===i)
  el.querySelector('button').setAttribute('aria-pressed',j===i)
 })
 windPlot(p)
 plot();draw()
}
function humidity(p){let e=t=>17.625*t/(243.04+t);return Math.min(100,round(100*Math.exp(e(p[7])-e(p[1]))))+'%'}
// The daylight panel follows the location's civil day, independent of forecast playback.
let solarTimer
function updateSolarClock(){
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
let snowMode=false
$('snowChart').onclick=()=>{
 snowMode=!snowMode
 $('snowChart').setAttribute('aria-pressed',snowMode)
 document.querySelector('.trend').classList.toggle('snow-mode',snowMode)
 $('lineKey').textContent=snowMode?'Est. depth (cm)':'Temperature (°C)'
 $('barKey').textContent=snowMode?'Est. snowfall (cm / 6 h)':'Precipitation (mm / 6 h)'
 hideReading()
 if(D)plot()
}
const margin=32
function plot(){
 const graph=$('graph'),w=graph.clientWidth,h=graph.clientHeight
 if(!w||!h)return
 $('chart').setAttribute('viewBox',`0 0 ${w} ${h}`)
 graph.setAttribute('aria-valuenow',i+1)
 graph.setAttribute('aria-valuetext',local(D[i]))
 const step=(w-margin*2)/all.length,base=h-29,zero=round(h*.58)
 const values=all.map(p=>snowMode?depthCm(p[10]):p[1])
 const amounts=all.map(p=>snowMode?p[9]:p[2])
 const barsMax=snowMode?Math.max(1,Math.ceil(Math.max(...amounts))):rmax
 const depths=snowMode?values.filter(Number.isFinite):[]
 const low=snowMode?(depths.length?Math.max(0,Math.floor(Math.min(...depths))-1):0):lo
 const high=snowMode?low+4*Math.max(1,Math.ceil((Math.max(0,...depths)-low)/4)):hi
 const X=j=>margin+(j+.5)*step,Y=t=>12+(zero-12)*(high-t)/(high-low)
 let a=`<rect fill="var(--focus)" x="${margin+i*4*step}" y="1" width="${step*4}" height="${base+4}" rx="5"/>`
 function guide(y,text,rain){
  a+=`<path stroke="var(--line)" d="M${margin} ${y}H${w-margin}"/><text x="${rain?w-margin+6:margin-6}" y="${y+4}" text-anchor="${rain?'start':'end'}" fill="${rain?'var(--blue)':'var(--grey)'}">${text}</text>`
 }
 for(let j=0;j<=4;j++){const v=low+j*(high-low)/4;guide(Y(v),v+(snowMode?'':'°'),false)}
 if(low<0&&high>0) a+=`<path stroke="var(--grey)" opacity=".42" stroke-dasharray="4 4" d="M${margin} ${Y(0)}H${w-margin}"/>`
 guide(base,0,true);guide(zero+15,barsMax,true)
 all.forEach((p,j)=>{
  const bar=(base-zero-15)*amounts[j]/barsMax
  a+=`<rect fill="var(--rain)" x="${X(j)-step*.39}" y="${base-bar}" rx="1" width="${step*.78}" height="${bar}"/>`
 })
 if(snowMode){
  const line=values.map((v,j)=>v==null?'':(values[j-1]==null?'M':'L')+X(j)+' '+Y(v)).join(' ')
  const active=i*4+1
  if(!values.some(v=>v!=null)){
   a+=`<text x="${w/2}" y="${zero/2}" text-anchor="middle">Snow depth unavailable</text>`
  }else{
   a+=`<path d="${line}" stroke="var(--heat)" fill="none" stroke-width="2.1" stroke-linejoin="round"/>`
   if(values[active]!=null)a+=`<circle cx="${X(active)}" cy="${Y(values[active])}" r="5" fill="var(--heat)" stroke="var(--panel)" stroke-width="2"/>`
  }
 }else{
  // Horizontal tangents at extrema keep the curve within the six-hour samples.
  const ys=values.map(Y)
  const slopes=ys.map((y,j)=>{
   const a=y-ys[j-1],b=ys[j+1]-y
   return a*b>0?2*a*b/(a+b):0
  })
  let path=`M${X(0)} ${ys[0]}`
  for(let j=1;j<ys.length;j++){
   path+=`C${X(j-1)+step/3} ${ys[j-1]+slopes[j-1]/3} ${X(j)-step/3} ${ys[j]-slopes[j]/3} ${X(j)} ${ys[j]}`
  }
  const active=i*4+1
  a+=`<defs><linearGradient id="warmth" x2="0" y2="1">
  <stop stop-color="#f79546" stop-opacity=".27"/><stop offset="1" stop-color="#f79546" stop-opacity=".015"/>
  </linearGradient></defs>
  <path d="${path}V${zero}H${X(0)}Z" fill="url(#warmth)"/>
  <path d="${path}" stroke="var(--heat)" stroke-width="2.1" fill="none" stroke-linecap="round"/>
  <circle cx="${X(active)}" cy="${ys[active]}" r="5" fill="var(--heat)" stroke="var(--panel)" stroke-width="2"/>`
 }
 $('chart').innerHTML=a+D.map((d,j)=>w<300&&j%2!==i%2?'':`<text text-anchor="middle" x="${margin+(j+.5)*step*4}" y="${h-6}" fill="${i===j?'var(--blue)':'var(--grey)'}" font-size="${w<360?10:12}" font-weight="${i===j?750:450}">${d.date.slice(8)}</text>`).join('')
}
function index(e){
 const r=$('chart').getBoundingClientRect()
 return Math.max(0,Math.min(all.length-1,Math.floor((e.clientX-r.left-margin)*all.length/(r.width-2*margin))))
}
let dismiss
function hideReading(){
 clearTimeout(dismiss)
 $('tooltip').hidden=true
}
$('graph').onclick=e=>{
 if(!D)return
 pick(Math.floor(index(e)/4))
 inspectReading(e)
 dismiss=setTimeout(hideReading,3000)
}
$('graph').onkeydown=e=>{
 const k={ArrowRight:i+1,ArrowUp:i+1,ArrowLeft:i-1,ArrowDown:i-1,Home:0,End:D?.length-1}[e.key]
 if(e.key==='Escape')hideReading()
 if(D&&k!==undefined){e.preventDefault();pick(Math.max(0,Math.min(D.length-1,k)))}
}
function inspectReading(e){
 clearTimeout(dismiss)
 const j=index(e),p=all[j],tip=$('tooltip'),box=$('graph').getBoundingClientRect()
 tip.innerHTML=`<small>${local(D[Math.floor(j/4)])} · ${p[0]}${p.shift?' ('+p.shift+')':''}</small><br>`+(snowMode?
  `Depth <b>${snowText(depthCm(p[10]),true)}</b><br>Snowfall ${snowText(p[9])}`:
  `<b>${deg(p[1])}C</b><br>${mm(p[2])} / 6 h`)
 tip.hidden=false
 const x=margin+(j+.5)*(box.width-2*margin)/all.length
 $('graph').style.setProperty('--cursor',x+'px')
 tip.style.left=Math.max(0,Math.min(box.width-tip.offsetWidth,x+tip.offsetWidth+12>box.width?x-tip.offsetWidth-12:x+12))+'px'
}
$('graph').onpointermove=e=>{if(D&&e.pointerType!=='touch')inspectReading(e)}
$('graph').onpointerleave=e=>{if(e.pointerType!=='touch')hideReading()}
$('graph').onblur=hideReading

$('back').onclick=$('prev').onclick=()=>pick(i-1)
$('forward').onclick=$('next').onclick=()=>pick(i+1)
const layout=document.querySelector('.layout')
const grip=$('grip')
grip.ondblclick=()=>layout.style.removeProperty('--share')
grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);document.body.classList.add('dragging')}
grip.onlostpointercapture=()=>document.body.classList.remove('dragging')
grip.onpointermove=e=>{
 if(!grip.hasPointerCapture(e.pointerId))return
 const r=layout.getBoundingClientRect()
 layout.style.setProperty('--share',100*(r.right-e.clientX-grip.clientWidth/2)/r.width+'%')
}
function expand(on){
 layout.classList.toggle('wide',on)
 $('expand').innerHTML=on?glyph('restore')+'Restore':glyph('expand')+'Expand'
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
