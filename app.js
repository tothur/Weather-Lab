const $=id=>document.getElementById(id),round=Math.round,deg=x=>x.toFixed(1)+'°',mm=x=>x>0&&x<.01?'&lt;0.01 mm':x.toFixed(2)+' mm'
const dir=p=>p[3]<.5?'Calm':['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][round(p[4]/22.5)%16]+' '+round(p[3])+' km/h'
const paths={
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
 play:'M6 4L20 12 6 20Z',pause:'M8 5v14M16 5v14',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
 wind:'M2 8h11a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2-4M5 16h9a3 3 0 1 1-3 3',
 arrow:'M12 21V3M5 10l7-7 7 7',drop:'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z',
 cloud:'M6 19a4.5 4.5 0 1 1 0-9 6.5 6.5 0 0 1 12.5 0 4.5 4.5 0 1 1 0 9Z',
 temp:'M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0M12 9v9',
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
 $('scope').onchange=()=>{layout.dataset.area=$('scope').selectedIndex;draw()}
 new ResizeObserver(draw).observe($('map'))
 new ResizeObserver(plot).observe($('graph'))
 new ResizeObserver(updateSolarClock).observe($('sun'))
 $('play').disabled=false
 stop()
 $('play').onclick=()=>{if(timer)stop();else{timer=setInterval(()=>show(i+1),1500);$('play').innerHTML=glyph('pause')+'Pause';$('play').setAttribute('aria-pressed',true);show(i+1)}}
 $('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['validUTC,tempC,precip6hMM,windKMH,fromDeg,cloudPercent,mslHpa,dewC,solar6hKWhM2\n'+all.map((p,j)=>[new Date(Date.parse(D[0].date+'T00:00Z')+21600000*(j+1)).toISOString(),...p.slice(1)].join(',')).join('\n')],{type:'text/csv'}));a.download=(F.catalog.includes(place)?place[0]:place[2].toFixed(3)+'_'+place[1].toFixed(3))+'-'+F.cycle+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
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
 $('period').textContent=local(D[0])+' – '+local(D[13])
 $('days').innerHTML=D.map((d,k)=>{
 const p=d.points[1],temps=d.points.map(q=>q[1]),a=Math.min(...temps),b=Math.max(...temps)
 d.rain=d.points.reduce((sum,q)=>sum+q[2],0)
 const offset=(a-lo)*100/(hi-lo),width=Math.max(1,(b-a)*100/(hi-lo))
 return `<tr>
  <td><button>${local(d,{weekday:'short'})} <span>${local(d)}</span></button></td>
  <td>${icon(p)}<span>${sky(p)}</span></td><td>${deg(a)}</td>
  <td class="range"><div><i style="margin-left:${offset}%;width:${width}%;background-size:${10000/width}% 100%;background-position:${offset*100/(100-width)}% 0"></i></div></td>
  <td>${deg(b)}</td><td class="${d.rain>=.1?'wet':''}">${mm(d.rain)}</td>
  <td><span class="wind-dir">${arrow(p)}${dir(p)}</span></td><td><span class="secondary-icon">${glyph('cloud')}</span>${round(p[5])}%</td>
  <td>${round(p[6])} hPa</td><td><span class="secondary-icon">${glyph('sun')}</span>${duration(d)}</td></tr>`
 }).join('')
 Array.from($('days').children).forEach((el,k)=>el.onclick=()=>{pick(k);window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})})
}
function stop(){clearInterval(timer);timer=null;$('play').innerHTML=glyph('play')+'Play';$('play').setAttribute('aria-pressed',false)}
function pick(k){if(!D)return;stop();show(k)}
function show(k){
 hideReading()
 i=k%14
 const d=D[i],p=d.points[1]
 $('date').textContent=local({date:d.localDate},{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+timeLabel(d)
 $('summary').style.setProperty('--clouds',p[5]/100)
 $('reading').innerHTML=`<strong>${p[1].toFixed(1)}<sup>°C</sup></strong><small>${icon(p)}${sky(p)}</small>`
 const metrics=[['Wind',dir(p)],['Pressure',round(p[6])+' hPa'],['Humidity',humidity(p)],['Daily precip.',mm(d.rain)]]
 $('metrics').innerHTML=metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')
 $('detail').textContent=local(d,{weekday:'short',day:'numeric',month:'short'})
 $('back').disabled=$('prev').disabled=i===0
 $('forward').disabled=$('next').disabled=i===13
 $('hours').innerHTML=d.points.map((q,j)=>{
  const facts=[['Wind',dir(q)],['Humidity',humidity(q)],['Cloud cover',round(q[5])+'%'],['Dew point',deg(q[7])+'C'],['Pressure',round(q[6])+' hPa'],['Solar',q[8].toFixed(2)+' kWh/m²']]
  return `<article><div class="row"><time>${q[0]}${q.shift?' <small>'+q.shift+'</small>':''}</time>${icon(q,q.light)}</div>
  <div class="reading">${deg(q[1])}C</div><div class="condition">${sky(q)}</div>
  <div class="water">${glyph("drop")}${mm(q[2])}</div>
  <dl>${facts.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl></article>`
 }).join('')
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
const margin=32
function plot(){
 const graph=$('graph'),w=graph.clientWidth,h=graph.clientHeight
 if(!w||!h)return
 $('chart').setAttribute('viewBox',`0 0 ${w} ${h}`)
 graph.setAttribute('aria-valuenow',i+1)
 graph.setAttribute('aria-valuetext',local(D[i]))
 const step=(w-margin*2)/56,base=h-29,zero=round(h*.58)
 const X=j=>margin+(j+.5)*step,Y=t=>12+(zero-12)*(hi-t)/(hi-lo)
 let a=`<rect fill="var(--focus)" x="${margin+i*4*step}" y="1" width="${step*4}" height="${base+4}" rx="5"/>`
 function guide(y,text,rain){
  a+=`<path stroke="var(--line)" d="M${margin} ${y}H${w-margin}"/><text x="${rain?w-margin+6:margin-6}" y="${y+4}" text-anchor="${rain?'start':'end'}" fill="${rain?'var(--blue)':'var(--grey)'}">${text}</text>`
 }
 for(let j=0;j<=4;j++){const v=lo+j*(hi-lo)/4;guide(Y(v),v+'°',false)}
 if(lo<0&&hi>0) a+=`<path stroke="var(--grey)" opacity=".42" stroke-dasharray="4 4" d="M${margin} ${Y(0)}H${w-margin}"/>`
 guide(base,0,true);guide(zero+15,rmax,true)
 all.forEach((p,j)=>{
  const bar=(base-zero-15)*p[2]/rmax
  a+=`<rect fill="var(--rain)" x="${X(j)-step*.39}" y="${base-bar}" rx="1" width="${step*.78}" height="${bar}"/>`
 })
 // Horizontal tangents at extrema keep the curve within the six-hour samples.
 const ys=all.map(p=>Y(p[1]))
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
 $('chart').innerHTML=a+D.map((d,j)=>w<300&&j%2!==i%2?'':`<text text-anchor="middle" x="${margin+(j+.5)*step*4}" y="${h-6}" fill="${i===j?'var(--blue)':'var(--grey)'}" font-size="${w<360?10:12}" font-weight="${i===j?750:450}">${d.date.slice(8)}</text>`).join('')
}
function index(e){
 const r=$('chart').getBoundingClientRect()
 return Math.max(0,Math.min(55,Math.floor((e.clientX-r.left-margin)*56/(r.width-2*margin))))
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
 const k={ArrowRight:i+1,ArrowUp:i+1,ArrowLeft:i-1,ArrowDown:i-1,Home:0,End:13}[e.key]
 if(e.key==='Escape')hideReading()
 if(D&&k!==undefined){e.preventDefault();pick(Math.max(0,Math.min(13,k)))}
}
function inspectReading(e){
 clearTimeout(dismiss)
 const j=index(e),p=all[j],tip=$('tooltip'),box=$('graph').getBoundingClientRect()
 tip.innerHTML=`<small>${local(D[Math.floor(j/4)])} · ${p[0]}${p.shift?' ('+p.shift+')':''}</small><br><b>${deg(p[1])}C</b><br>${mm(p[2])} / 6 h`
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
const layout=document.querySelector('.layout'), viewport=document.querySelector('.viewport')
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
 viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2
 viewport.scrollTop=(viewport.scrollHeight-viewport.clientHeight)/2
}
$('expand').onclick=()=>{
 const on=!layout.classList.contains('wide')
 expand(on)
 document.querySelector('.atlas').scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('picker').open&&layout.classList.contains('wide'))expand(false)})
let raster,cacheKey
const outlines=[]
const labels=[]
function draw(){
 const area=$('scope').selectedIndex,d=D[i],[w,s,e,n,nx,ny]=F.bounds[area],canvas=$('map')
 const ratio=Math.min(2,devicePixelRatio),W=canvas.clientWidth,H=canvas.clientHeight
 canvas.width=W*ratio;canvas.height=H*ratio
 const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio)
 let h=H,y0=0
 const gx=x=>(x-w)*W/(e-w),gy=y=>y0+(n-y)*h/(n-s)
 const palette=[
 ['#6654ac','#3c88c0','#83d7dd','#d0edcd','#fbe28a','#f59255','#c43749'],
 night?['#172538','#203c56','#235474','#21749b','#189cae','#51c9cf','#91dded','#b5a2ff','#fa9bde']:
 ['#eff4f7','#d7f0eb','#a3e3da','#71d2c8','#49b9c3','#369acc','#3473c5','#414ba7','#762b88'],
 ['#eef4f7','#a1dddd','#54abc7','#32669d','#c89753','#ce6441'],
 ['#437aac','#91b3cd','#c1ccda','#e1e4e6','#fafafa']][L]
 const ticks=[area===2?[-60,-40,-20,0,20,40,60]:[-30,-20,-10,0,10,20,30],[0,.1,.5,1,2,5,10,20,50],[0,10,20,30,50,80],[0,25,50,75,100]][L]
 const grad='linear-gradient(to right,'+palette.join(',')+')'
 $('bar').style.background=grad;$('ticks').innerHTML=ticks.map(t=>'<span>'+t+(L===1&&t===50?'+':'')+'</span>').join('')
 $('scale').textContent=['2 m temperature (°C)','24 h precipitation (mm)','10 m wind (km/h)','Cloud cover (%)'][L]
 $('valid').textContent=local(d)+(L===1?' · 00–00 UTC':' · 12 UTC')
 canvas.setAttribute('aria-label',[$('scope').value,$('scale').textContent,$('valid').textContent].join(' · '))
 Array.from($('tabs').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===L))
 const key=[area,i,L,night].join('/')
 if(key!==cacheKey){
 const a=document.createElement('canvas');a.width=nx;a.height=ny
 const c=a.getContext('2d'),im=c.createImageData(nx,ny),raw=atob(d.maps[area])
 const colors=palette.map(v=>v.slice(1).match(/../g).map(x=>parseInt(x,16)))
 const lut=Array.from({length:256},(_,j)=>{
 let v=L===0?(j-140)/2:L===1?Math.expm1(j/36):j,k=0
 while(k<ticks.length-2&&v>ticks[k+1])k++
 const f=Math.max(0,Math.min(1,(v-ticks[k])/(ticks[k+1]-ticks[k])))
 return [...colors[k].map((q,m)=>q*(1-f)+colors[k+1][m]*f),255]})
 for(let j=0;j<nx*ny;j++)im.data.set(lut[raw.charCodeAt(j+L*nx*ny)],j*4)
 c.putImageData(im,0,0)
 // Resample the coarse regional image once, keeping borders and labels sharp.
 if(area===0){
  raster=document.createElement('canvas')
  raster.width=nx*6;raster.height=ny*6
  const enlarged=raster.getContext('2d')
  enlarged.imageSmoothingQuality='high'
  enlarged.drawImage(a,0,0,raster.width,raster.height)
 }else raster=a
 cacheKey=key
 }
 ctx.beginPath();ctx.rect(0,y0,W,h);ctx.clip()
 const factor=raster.width/nx
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(raster,factor/2,factor/2,raster.width-factor,raster.height-factor,0,y0,W,h)
 if(!outlines[area]){
  const path=new Path2D()
  for(const line of lines){
   let last=999
   for(const [x,y] of line){
    path[Math.abs(last-x)>180?'moveTo':'lineTo']((x-w)/(e-w),(n-y)/(n-s))
    last=x
   }
  }
  outlines[area]=path
 }
 const edges=new Path2D()
 edges.addPath(outlines[area],new DOMMatrix([W,0,0,h,0,y0]))
 ctx.strokeStyle=night&&L===1?'#e1efff99':'#13283877';ctx.lineWidth=.8;ctx.stroke(edges)
 labels.length=0
 const markers=area===0?[0,1,2,3,4,5,6,7]:area===1?[0,8,9,10,11,12,13,14,15,2]:[0,16,17,18,19,20,21,22,23]
 for(const j of [-1,...markers]){
 const selected=j===-1
 const city=selected?place:F.catalog[j]
 const [name,x,y]=city
 if(!inside(x,y,area)||(!selected&&city===place))continue
 const X=gx(x),Y=gy(y),p=d.points[1]
 const value=selected?[p[1],d.rain,p[3],p[5]][L]:d.cities[j][L]
 const label=name+' '+(L===1?value.toFixed(1):round(value))+['°','','','%'][L]
 ctx.font=(selected?'650 ':'500 ')+(W<410?11:selected?14:13)+'px -apple-system, system-ui, sans-serif'
 const width=ctx.measureText(label).width+14,left=Math.max(3,Math.min(W-width-3,X-width/2))
 const top=Y<34||(selected&&Y<H-34)?Y+8:Y-31
 const box=[Math.min(left,X-4),Math.min(top,Y-4),Math.max(left+width,X+4),Math.max(top+23,Y+4)]
 if(labels.some(([l,t,r,b])=>box[1]<b+2&&box[3]>t-2&&box[0]<r+3&&box[2]>l-3))continue
 labels.push([...box,city])
 ctx.fillStyle=selected?(night?'#f0f7ff':'#142239'):night?'#161c24ed':'#fffffff2'
 ctx.beginPath();ctx.roundRect(left,top,width,23,6);ctx.fill()
 ctx.fillStyle=(selected?!night:night)?'white':'#14191e';ctx.fillText(label,left+7,top+16)
 ctx.beginPath();ctx.arc(X,Y,selected?4:3,0,7);ctx.fillStyle='#192234';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
 }
}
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
