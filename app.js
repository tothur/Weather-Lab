const $=id=>document.getElementById(id),round=Math.round,deg=x=>x.toFixed(1)+'°',mm=x=>x>0&&x<.01?'&lt;0.01 mm':x.toFixed(2)+' mm'
const dir=p=>p[3]<.5?'Calm':['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][round(p[4]/22.5)%16]+' '+round(p[3])+' km/h'
const sky=p=>p[5]>87?'Overcast':p[5]>60?'Cloudy':p[5]>20?'Partly cloudy':'Clear'
const icon=p=>'<svg viewBox="0 0 32 28" fill="none" style="fill:none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+(p[5]<61?'<circle cx="12" cy="11" r="6" stroke="#de9514"/>':'')+(p[5]>20?'<path fill="var(--panel)" d="M8 22a6 6 0 1 1 0-12 8 8 0 0 1 15 1 5.5 5.5 0 1 1 0 11Z"/>':'')+'</svg>'
const local=(d,opt={day:'numeric',month:'short'})=>new Date(d.date+'T12:00Z').toLocaleDateString('en-GB',{...opt,timeZone:'UTC'})
const make=(content,box='0 0 320 86')=>'<svg viewBox="'+box+'">'+content+'</svg>'
let F,D,lines,all,i=0,L=1,timer,lo,hi,rmax,night=localStorage.theme?localStorage.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches
function theme(){document.body.classList.toggle('dark',night);$('theme').textContent=night?'☼　☾':'☀　☾';if(D)draw()}
theme()
$('theme').onclick=()=>{night=!night;localStorage.theme=night?'dark':'light';theme()}
async function init(){
 const res=await fetch('forecast.gz',{cache:'no-store'})
 if(!res.ok)throw Error('Missing forecast')
 const buf=await res.arrayBuffer()
 F=JSON.parse(await new Response(new Uint8Array(buf)[0]===31?new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')):buf).text())
 lines=await (await fetch('lines.json')).json()
 D=F.days;all=D.flatMap(d=>d.points)
 lo=Math.floor((Math.min(...all.map(p=>p[1]))-1)/2)*2
 hi=Math.ceil((Math.max(...all.map(p=>p[1]))+1)/2)*2
 rmax=Math.max(1,Math.ceil(Math.max(...all.map(p=>p[2]))))
 $('run').textContent='ECMWF AIFS Single 2.0 · '+local(D[0])+' 00 UTC'
 if(Date.now()-Date.parse(D[0].date+'T00:00Z')>36*3600000)$('run').prepend('Older run · ')
 $('period').textContent=local(D[0])+' – '+local(D[13])
 $('days').innerHTML=D.map((d,k)=>{
 const p=d.points[1],temps=d.points.map(q=>q[1]),a=Math.min(...temps),b=Math.max(...temps)
 d.rain=d.points.reduce((sum,q)=>sum+q[2],0)
 const width=100/(hi-lo)
 return '<tr><td><button>'+local(d,{weekday:'short',day:'numeric',month:'short'})+'</button></td><td>'+icon(p)+sky(p)+'</td><td>'+deg(a)+'</td><td class="range"><div style="margin-left:'+(a-lo)*width+'%;width:'+Math.max(1,(b-a)*width)+'%;background:linear-gradient(90deg,hsl('+(210-(a-lo)*width*1.95)+' 75% 73%),hsl('+(210-(b-lo)*width*1.95)+' 80% 66%))"></div></td><td>'+deg(b)+'</td><td>'+mm(d.rain)+'</td><td>'+dir(p)+'</td><td>'+round(p[5])+'%</td><td>'+round(p[6])+' hPa</td><td>'+Math.floor(d.sun[3]/60)+' h '+d.sun[3]%60+' m</td></tr>'
 }).join('')
 Array.from($('days').children).forEach((el,k)=>el.onclick=()=>{pick(k);window.scrollTo({top:0,behavior:'smooth'})})
 Array.from($('tabs').children).forEach((el,k)=>el.onclick=()=>{L=k;draw()})
 $('scope').onchange=()=>{layout.dataset.area=$('scope').selectedIndex;draw()}
 new ResizeObserver(draw).observe($('map'))
 $('play').onclick=()=>{if(timer)stop();else{timer=setInterval(()=>show(i+1),1500);$('play').textContent='Ⅱ　Pause';show(i+1)}}
 $('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['validUTC,tempC,precip6hMM,windKMH,fromDeg,cloudPercent,mslHpa,dewC,solar6hKWhM2\n'+all.map((p,j)=>[new Date(Date.parse(D[0].date+'T00:00Z')+21600000*(j+1)).toISOString(),...p.slice(1)].join(',')).join('\n')],{type:'text/csv'}));a.download='Budapest-'+F.cycle+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 show(0)
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='▶　Play'}
function pick(k){stop();show(k)}
function show(k){
 i=k%14
 const d=D[i],p=d.points[1],sun=d.sun
 $('date').textContent=local(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+p[0]+' Budapest time'
 $('summary').innerHTML='<div class="metric">'+icon(p)+'<div><strong>'+deg(p[1])+'C</strong><small>'+sky(p)+'</small></div></div>'+['Wind','Pressure','Humidity','Daily precip.'].map((l,j)=>'<div><label>'+l+'</label><b>'+[dir(p),round(p[6])+' hPa',humidity(p),mm(d.rain)][j]+'</b></div>').join('')
 $('detail').textContent=local(d,{weekday:'short',day:'numeric',month:'short'})
 $('prev').disabled=i===0
 $('next').disabled=i===13
 $('hours').innerHTML=d.points.map((q,j)=>{
  const facts=[['Wind',dir(q)],['Humidity',humidity(q)],['Cloud cover',round(q[5])+'%'],['Dew point',deg(q[7])+'C'],['Pressure',round(q[6])+' hPa'],['Solar',q[8].toFixed(2)+' kWh/m²']]
  return `<article><div class="row"><time>${q[0]}${j===3?' <small>+1 day</small>':''}</time>${icon(q)}</div>
  <div class="reading">${deg(q[1])}C</div><div class="condition">${sky(q)}</div>
  <div class="water"><svg viewBox="0 0 20 24"><path d="M10 1C8 6 2 11 2 15a8 8 0 0 0 16 0c0-4-6-9-8-14Z"/></svg>${mm(q[2])}</div>
  <dl>${facts.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl></article>`
 }).join('')
 Array.from($('days').children).forEach((el,j)=>el.classList.toggle('selected',j===i))
 $('suntext').textContent='Sunrise '+sun[0]+' · Sunset '+sun[2]
 const xy=j=>[20+3.5*j,61-52*Math.max(0,sun[4][j])/Math.max(...sun[4])]
 const [x,y]=xy(round(sun[5]*80))
 $('sun').innerHTML=make('<path stroke="var(--line)" d="M20 61H300"/><polyline fill="none" stroke="#eeaa1f" stroke-width="2" points="'+sun[4].map((_,j)=>xy(j)).join(' ')+'"/><circle fill="#eeaa1f" cx="'+x+'" cy="'+y+'" r="5"/>'+sun.slice(0,3).map((v,j)=>'<text font-size="12" x="'+(20+140*j)+'" y="81" text-anchor="middle">'+v+'</text>').join(''))
 $('windtext').textContent=dir(p)+' · 12 UTC'
 $('wind').innerHTML=D.map((v,j)=>'<button aria-label="'+local(v)+' '+dir(v.points[1])+'" title="'+dir(v.points[1])+'" style="'+(i===j?'background:var(--focus)':'')+'"><i style="transform:rotate('+(v.points[1][4]+180)+'deg)">↑</i>'+v.date.slice(8)+'</button>').join('')
 Array.from($('wind').children).forEach((el,j)=>el.onclick=()=>pick(j))
 plot();draw()
}
function humidity(p){let e=t=>17.625*t/(243.04+t);return Math.min(100,round(100*Math.exp(e(p[7])-e(p[1]))))+'%'}
function plot(){
 const X=j=>43+(j+.5)*11.25,Y=t=>236-215*(t-lo)/(hi-lo)
 let a='<rect fill="var(--focus)" x="'+(43+i*45)+'" y="8" width="45" height="232" rx="6"/>'
 for(let j=0;j<=4;j++){let y=236-215*j/4;a+='<path stroke="var(--line)" d="M43 '+y+'H673"/><text x="35" y="'+(y+5)+'" text-anchor="end">'+ +(lo+j*(hi-lo)/4).toFixed(1)+'</text><text x="684" y="'+(y+5)+'">'+ +(j*rmax/4).toFixed(2)+'</text>'}
 all.forEach((p,j)=>{let h=215*p[2]/rmax;a+='<rect fill="#4689ed" x="'+(X(j)-4)+'" y="'+(236-h)+'" width="8" height="'+h+'"/>'})
 a+='<polyline stroke="currentColor" stroke-width="2" fill="none" points="'+all.map((p,j)=>[X(j),Y(p[1])]).join(' ')+'"/><circle cx="'+X(i*4+1)+'" cy="'+Y(D[i].points[1][1])+'" r="5"/>'
 $('chart').innerHTML=a+D.map((d,j)=>'<text text-anchor="middle" x="'+(65+j*45)+'" y="263" font-weight="'+(i===j?750:400)+'">'+d.date.slice(8)+'</text>').join('')
}
function index(e){let r=$('chart').getBoundingClientRect();return Math.max(0,Math.min(55,Math.floor(((e.clientX-r.left)*720/r.width-43)/11.25)))}
$('graph').onclick=e=>pick(Math.floor(index(e)/4))
$('graph').onpointermove=e=>{if(!D)return;let j=index(e),p=all[j],tip=$('tooltip');tip.hidden=false;tip.style.left=Math.min(62,j*100/56)+'%';tip.innerHTML=local(D[Math.floor(j/4)])+' · '+p[0]+(j%4===3?' (+1)':'')+'<br><b>'+deg(p[1])+'C</b><br>'+mm(p[2])+' / 6 h'}
$('graph').onpointerleave=()=>$('tooltip').hidden=true
$('prev').onclick=()=>pick(i-1)
$('next').onclick=()=>pick(i+1)
const layout=document.querySelector('.layout'), viewport=document.querySelector('.viewport')
const mobile=matchMedia('(max-width: 850px)')
const size=$('size'),grip=$('grip')
function resizeMap(){
 const max=Math.min(.70,1-370/layout.clientWidth)
 const share=.53+(max-.53)*size.value/100
 layout.style.setProperty('--share',share*100+'%')
 const zoom=mobile.matches||layout.classList.contains('wide')
 const x=(viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth
 const y=(viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight
 viewport.style.setProperty('--zoom',zoom?100+Number(size.value)+'%':'100%')
 if(zoom){
  viewport.scrollLeft=x*viewport.scrollWidth-viewport.clientWidth/2
  viewport.scrollTop=y*viewport.scrollHeight-viewport.clientHeight/2
 }
 document.querySelector('.sizing label').textContent=zoom?'Map zoom':'Map size'
 size.setAttribute('aria-valuetext',round(zoom?100+Number(size.value):share*100)+'%')
}
size.oninput=resizeMap
mobile.addEventListener('change',()=>{size.value=0;resizeMap()})
window.addEventListener('resize',resizeMap)
grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);document.body.classList.add('dragging')}
grip.onlostpointercapture=()=>document.body.classList.remove('dragging')
grip.onpointermove=e=>{
 if(!grip.hasPointerCapture(e.pointerId))return
 const r=layout.getBoundingClientRect()
 size.value=100*((r.right-e.clientX-10)/r.width-.53)/(Math.min(.70,1-370/r.width)-.53)
 resizeMap()
}
function expand(on){
 layout.classList.toggle('wide',on)
 $('expand').textContent=on?'↙ Restore':'⤢ Expand'
 $('expand').setAttribute('aria-pressed',on)
 size.value=on?(mobile.matches?60:0):layout.dataset.previous||0
 resizeMap()
}
$('expand').onclick=()=>{
 const on=!layout.classList.contains('wide')
 if(on)layout.dataset.previous=size.value
 expand(on)
 document.querySelector('.atlas').scrollIntoView({block:'nearest'})
}
$('reset').onclick=grip.ondblclick=()=>{size.value=0;resizeMap()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&layout.classList.contains('wide'))expand(false)})
resizeMap()
let raster,cacheKey
const outlines=[]
function draw(){
 const area=$('scope').selectedIndex,d=D[i],[w,s,e,n,nx,ny]=F.bounds[area],canvas=$('map')
 const ratio=Math.min(2,devicePixelRatio),W=canvas.clientWidth,H=canvas.clientHeight
 canvas.width=W*ratio;canvas.height=H*ratio
 const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio)
 let h=H,y0=0
 const gx=x=>(x-w)*W/(e-w),gy=y=>y0+(n-y)*h/(n-s)
 const palette=[['#6654ac','#3c88c0','#83d7dd','#d0edcd','#fbe28a','#f59255','#c43749'],['#edf5f5','#beefdf','#72d4ce','#38a6c6','#2769b5','#52319a','#952375'],['#eef4f7','#a1dddd','#54abc7','#32669d','#c89753','#ce6441'],['#437aac','#91b3cd','#c1ccda','#e1e4e6','#fafafa']][L]
 const ticks=[area===2?[-60,-40,-20,0,20,40,60]:[-30,-20,-10,0,10,20,30],[0,.1,.5,2,5,20,100],[0,10,20,30,50,80],[0,25,50,75,100]][L]
 const grad='linear-gradient(to right,'+palette.join(',')+')'
 $('bar').style.background=grad;$('ticks').innerHTML=ticks.map(t=>'<span>'+t+'</span>').join('')
 $('scale').textContent=['2 m temperature (°C)','24 h precipitation (mm)','10 m wind (km/h)','Cloud cover (%)'][L]
 $('valid').textContent=local(d)+(L===1?' · 00–00 UTC':' · 12 UTC')
 Array.from($('tabs').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===L))
 const key=[area,i,L].join('/')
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
 raster=a;cacheKey=key
 }
 ctx.beginPath();ctx.rect(0,y0,W,h);ctx.clip()
 ctx.imageSmoothingQuality='high';ctx.drawImage(raster,.5,.5,nx-1,ny-1,0,y0,W,h)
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
 ctx.strokeStyle='#13283877';ctx.lineWidth=.8;ctx.stroke(edges)
 let taken=[]
 for(let j of (area===0?[0,1,2,3,4,5,6,7]:area===1?[0,8,9,10,11,12,13,14,15,2]:[0,16,17,18,19,20,21,22,23])){
 const [name,x,y]=F.places[j],X=gx(x),Y=gy(y),value=d.cities[j][L]
 const label=name+' '+(L===1?value.toFixed(1):round(value))+['°','','','%'][L]
 ctx.font=(j?'500 ':'bold ')+(W<410?11:j?13:15)+'px Arial'
 let width=ctx.measureText(label).width+10,left=Math.max(2,Math.min(W-width-2,X-width/2)),top=Y<y0+30||!j?Y+7:Y-28
 if(taken.some(([l,t,r])=>Math.abs(t-top)<29&&left<r+3&&left+width>l-3))continue
 taken.push([left,top,left+width])
 ctx.fillStyle=night?'#161c24ed':'#fffffff2';ctx.beginPath();ctx.roundRect(left,top,width,21,5);ctx.fill()
 ctx.fillStyle=night?'white':'#14191e';ctx.fillText(label,left+5,top+15)
 ctx.beginPath();ctx.arc(X,Y,3,0,7);ctx.fillStyle='#192234';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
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
