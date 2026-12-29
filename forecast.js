let sampleHour=1
const hh=j=>['06','12','18','24'][j]
function renderReport(){
 if(!D||mode!=='report')return
 const d=D[i],p=d.points[sampleHour]
 const terrain=placeTerrain(place)
 $('stationPos').textContent=formatCoords(place[1],place[2])+(terrain?' · '+terrain.site+' m':'')
 $('subDate').textContent=(hu?String(i+1)+'. nap':'Day '+String(i+1).padStart(2,'0'))+' / '+D.length+'   ·   T+'+String(i*24+(sampleHour+1)*6).padStart(3,'0')+' h   ·   '+hh(sampleHour)+':00 UTC'
 $('dialTime').textContent=hh(sampleHour)+':00 UTC'
 $('dialSky').textContent=sky(p)
 $('dialNum').innerHTML=one(p[1])+'<sup>°C</sup>'
 $('localTime').textContent=p[0]+' '+d.tz+(p.shift?' '+tr(p.shift):'')
 $('solarRow').innerHTML=[[(hu?'Kel · ':'Rise · ')+d.tz,d.sun[0]],[tr('Daylight'),duration(d)],[(hu?'Nyugszik · ':'Set · ')+d.tz,d.sun[2]]].map(([label,v])=>'<span>'+label+'<b>'+v+'</b></span>').join('')
 Array.from($('hourTabs').children).forEach((el,j)=>{
  el.setAttribute('aria-pressed',j===sampleHour)
  el.setAttribute('aria-label',hh(j)+':00 UTC')
  const article=$('hours').children[j]
  if(article){
   article.classList.toggle('selected',j===sampleHour)
   article.querySelector('button').setAttribute('aria-pressed',j===sampleHour)
   if(article.dataset.formatted)return
   article.dataset.formatted='1'
   const cols=article.querySelectorAll('dd'),q=d.points[j]
   cols[2].innerHTML=arrow(q)+dir(q)
   for(const [k,v,color] of [[3,parseFloat(humidity(q)),'var(--blue)'],[4,q[5],'var(--cloud)']]){
    cols[k].innerHTML='<span class="micro" aria-hidden="true"><i style="width:'+v+'%;background:'+color+'"></i></span>'+round(v)+'%'
   }
  }
 })
 renderDial()
}
function renderDial(){
 const setup=canvasSize($('clock'))
 if(!setup||!D)return
 const d=D[i],sun=d.sun,[c,w,h]=setup
 for(const [el,limit] of [[$('change'),$('stationPos').clientWidth-34],[$('dialNum'),w*.56]]){
  el.style.fontSize=''
  if(el.scrollWidth>limit)el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)*limit/el.scrollWidth+'px'
 }
 const r=w/2,lime=night?'#dfff2b':'#4a6600',grey=night?'#8891a2':'#69717e',ink=night?'#fcfcff':'#080a12',bg=night?'#050609':'#eff1ef',track=night?'#323843':'#ced2d9'
 c.translate(r,r)
 const at=m=>turn*(m/1440-.25),mins=t=>{const [a,b]=String(t).split(':').map(Number);return a*60+b}
 const start=mins(sun[0])-mins(d.points[1][0])+720
 const arc=(a,b,k,line,col)=>{
  c.beginPath();c.arc(0,0,r*k,at(a),at(b));c.strokeStyle=col;c.lineWidth=line;c.stroke()
 }
 arc(0,1440,.941,1,grey);arc(0,1440,.79,1,track)
 arc(0,1440,.9,r*.043,track)
 if(sun[3]===1440)arc(0,1440,.9,r*.043,lime)
 else if(sun[3]&&Number.isFinite(start))arc(start,start+sun[3],.9,r*.043,lime)
 for(let m=0;m<1440;m+=10){
  c.save();c.rotate(m*turn/1440)
  c.beginPath();c.moveTo(0,-r*.87);c.lineTo(0,-r*(m%60===0?.793:.83))
  c.strokeStyle=(m-start+2880)%1440<sun[3]?lime:m%60===0?ink:grey;c.lineWidth=m%60===0?1.7:.8;c.stroke()
  if(m%360===0){
   const active=m===((sampleHour+1)*360)%1440
   c.beginPath();c.arc(0,-r*.94,active?r*.049:r*.028,0,turn);c.fillStyle=active?lime:ink;c.fill();c.strokeStyle=bg;c.lineWidth=2;c.stroke()
   c.translate(0,-r*.704);c.rotate(-m*turn/1440);c.fillStyle=active?lime:ink
   c.font='500 '+Math.max(9,w*.036)+'px Plex,monospace';c.textAlign='center';c.textBaseline='middle'
   c.fillText(String(m/60||24).padStart(2,'0'),0,0)
  }
  c.restore()
 }
}
function wireReport(){
 $('hours').onclick=e=>{
  if(e.target.closest('.cloudToggle'))return toggleClouds()
  const b=e.target.closest('.hourPick')
  if(!b)return
  sampleHour=+b.dataset.hour;pick(i)
  $('hours').children[sampleHour].querySelector('button').focus({preventScroll:true})
 }
 Array.from($('hourTabs').children).forEach((b,j)=>b.onclick=()=>{sampleHour=j;pick(i)})
 $('clock').onclick=e=>{
  const a=e.target.getBoundingClientRect()
  sampleHour=(Math.round(Math.atan2(e.clientX-a.left-a.width/2,a.top+a.height/2-e.clientY)*4/turn)+3)%4
  pick(i)
 }
}
let snowMode=false
$('snowChart').onclick=()=>{
 snowMode=!snowMode
 $('snowChart').setAttribute('aria-pressed',snowMode)
 document.querySelector('.trend').classList.toggle('snow-mode',snowMode)
 updateChartLabels()
 hideReading()
 if(D)plot()
}
function updateChartLabels(){
 $('snowChart').setAttribute('aria-label',snowMode?(hu?'Hőmérséklet és csapadék megjelenítése':'Show temperature and precipitation'):tr('Show snow chart'))
 $('lineKey').textContent=snowMode?tr('Est. depth (cm)'):tr('Temperature (°C)')
 $('barKey').textContent=snowMode?tr('Est. snowfall (cm / 6 h)'):tr('Precipitation (mm / 6 h)')
}
let margin=32,chartCache
function plot(){
 if(mode!=='report')return
 const graph=$('graph'),w=graph.clientWidth,h=graph.clientHeight
 if(!D||!w||!h)return
 const small=w<615,thin=w<445,n=4*i+sampleHour
 const key=[w,h,night,snowMode].join('/')
 if(chartCache?.data===all&&chartCache.key===key){
  chartCache.select(n)
  return
 }
 margin=thin?44:small?56:78
 const end=w-(thin?6:11),u=(end-margin)/all.length,top=thin?35:50,z=round(h*.49),rainBase=round(h*.635),cloudTop=round(h*.66),cloudH=round(h*.051),windTop=round(h*.75),windBase=round(h*.855),prTop=round(h*.89),bot=h-6
 const X=k=>margin+(k+.5)*u
 const temp=all.map(p=>snowMode?depthCm(p[10]):p[1]),rain=all.map(p=>snowMode?p[9]:p[2]),pressure=all.map(p=>p[6])
 const depthPeak=Math.max(...temp),depthStep=depthPeak>3?.5:depthPeak>1?.25:depthPeak>.4?.1:.05
 const low=snowMode?0:lo,high=snowMode?4*depthStep*Math.max(1,Math.ceil(depthPeak/(4*depthStep))):hi
 const barMax=snowMode?Math.max(1,Math.ceil(Math.max(...rain))):rmax
 const pMin=Math.floor(Math.min(...pressure)),pMax=Math.max(pMin+1,Math.ceil(Math.max(...pressure))),windMax=Math.max(5,Math.ceil(Math.max(...all.map(p=>p[3]))/5)*5)
 const Y=t=>top+(z-top)*(high-t)/(high-low),P=t=>prTop+(bot-prTop)*(pMax-t)/(pMax-pMin)
 const ink='var(--ink)',grey='var(--muted)',line='var(--line)',a='var(--accent)',blue='var(--rain)',purple=night?'#c5adff':'#7359aa',base='var(--paper)'
 let svg=''
 const rect=(x,y,b,d,color,o=1)=>'<rect x="'+x+'" y="'+y+'" width="'+b+'" height="'+d+'" fill="'+color+'" opacity="'+o+'"/>'
 const path=(d,c,s=1,opacity=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+s+'" opacity="'+opacity+'" stroke-linejoin="round"/>'
 const label=(x,y,t,c=grey,anchor='start',name='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" style="fill:'+c+'" class="'+name+'">'+t+'</text>'
 const dot=(x,y,c,r=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+base+'" stroke-width="1.5"/>'
 function curve(series,scale){
  const v=series.map(x=>x==null?null:scale(x))
  const slope=k=>{
   if(v[k-1]==null||v[k+1]==null)return 0
   const l=v[k]-v[k-1],r=v[k+1]-v[k]
   return l*r>0?2*l*r/(l+r):0
  }
  return v.map((y,k)=>y==null?'':v[k-1]==null?'M'+X(k)+' '+y:'C'+(X(k-1)+u/3)+' '+(v[k-1]+slope(k-1)/3)+' '+(X(k)-u/3)+' '+(y-slope(k)/3)+' '+X(k)+' '+y).join(' ')
 }
 svg+='<rect id="dayShade" width="'+u*4+'" height="'+h+'" fill="var(--focus)"/>'
 D.forEach((d,k)=>{
  const x=margin+(k*4+2)*u
  svg+=path('M'+(x-u*2)+' 0 V'+h,line)
  if(!thin)svg+=label(x,12,local(d,{weekday:'short'}).toUpperCase(),grey,'middle','week')
  svg+=label(x,thin?17:33,d.date.slice(8),ink,'middle','dayNum')
 })
 svg+=path('M'+end+' 0 V'+h,line)
 svg+=label(0,thin?17:33,'UTC',grey)
 for(let j=0;j<=4;j++){
  const t=low+j*(high-low)/4
  svg+=path('M'+margin+' '+Y(t)+' H'+end,t===0?'var(--rule)':line)
  svg+=label(margin-9,Y(t)+4,decimal(Number(t.toFixed(2)))+(snowMode?'':'°'),grey,'end')
 }
 const trace=curve(temp,Y)
 if(temp.every(Number.isFinite)){
  svg+='<defs><clipPath id="mass"><path d="'+trace+' L'+X(all.length-1)+' '+z+' H'+X(0)+' Z"/></clipPath></defs><g clip-path="url(#mass)">'
  for(let x=X(0);x<=end;x+=thin?3:4)svg+=path('M'+x+' '+top+' V'+z,a,thin?1:1.75,.28)
  svg+='</g>'
 }
 if(!temp.some(Number.isFinite))svg+=label((margin+end)/2,Y((low+high)/2),tr('Depth unavailable'),grey,'middle')
 svg+=path(trace,a,2.4)
 for(let j=1;j<all.length;j+=4)if(temp[j]!=null)svg+=dot(X(j),Y(temp[j]),a,thin?2.3:3.4)
 svg+=label(0,z+15,barMax+(snowMode?' cm':' mm'),blue)
 svg+=label(margin-9,rainBase,'0',grey,'end')
 svg+=path('M'+margin+' '+rainBase+' H'+end,line)
 svg+=label(0,cloudTop+cloudH/2+4,hu?(thin?'FELHŐ %':'FELHŐZET %'):(thin?'CLD %':'CLOUD %'),purple)
 svg+=label(0,windTop+6,hu?'SZÉL':'WIND',ink)
 svg+=label(0,windTop+20,windMax+(thin?'':' km/h'),grey)
 if(thin)svg+=label(0,windTop+32,'km/h',grey)
 svg+=label(margin-9,windBase,'0',grey,'end')
 svg+=path('M'+margin+' '+windBase+' H'+end,line)
 svg+=label(0,prTop+4,pMax,grey)
 svg+=label(0,(prTop+bot)/2+4,'hPa',ink)
 svg+=label(0,bot,pMin,grey)
 all.forEach((p,k)=>{
  const x=X(k),b=(rainBase-z-10)*rain[k]/barMax
  if(b>0)svg+=rect(x-u*.38,rainBase-b,u*.76,b,blue)
  svg+=rect(x-u*.435,cloudTop,u*.87,cloudH,purple,.085+.915*p[5]/100)
  const wh=(windBase-windTop-8)*p[3]/windMax
  svg+=rect(x-u*.18,windBase-wh,Math.max(1,u*.36),wh,ink,.68)
  if(k%4===1&&p[3]>=.5)svg+='<g transform="translate('+x+' '+(windTop-3)+') rotate('+(p[4]+180)+') scale('+(thin?.72:1)+')">'+path('M0 7 V-7 M-4 -2 L0 -7 L4 -2',ink,1.55)+'</g>'
 })
 svg+=path(curve(pressure,P),ink,1.5)
 const chart=$('chart')
 chart.setAttribute('viewBox','0 0 '+w+' '+h)
 chart.innerHTML=svg+'<g id="sampleCursor"></g>'
 graph.style.setProperty('--dx',u+'px')
 // Only the selection changes while scrubbing through a location's run.
 const days=chart.querySelectorAll('.dayNum'),weeks=chart.querySelectorAll('.week')
 let previous=-1
 function select(index){
  if(previous===index)return
  const day=Math.floor(index/4),old=Math.floor(previous/4)
  if(day!==old){
   if(old>=0){
    days[old].style.fill=ink
    if(!thin)weeks[old].style.fill=grey
   }
   days[day].style.fill=a
   if(!thin)weeks[day].style.fill=a
   $('dayShade').setAttribute('x',margin+day*4*u)
  }
  previous=index
  const x=X(index)
  $('sampleCursor').innerHTML=path('M'+x+' '+(top-9)+' V'+h,a,1.15,.88)+
   '<path d="M'+(x-5)+' '+(top-10)+' h10 l-5 7z" fill="'+a+'"/>'+
   (temp[index]==null?'':dot(x,Y(temp[index]),a,5.5))+dot(x,P(pressure[index]),a,4.3)
  graph.setAttribute('aria-valuenow',index+1)
  graph.setAttribute('aria-valuetext',reportText(index).replace(/<[^>]+>/g,' ').replaceAll('&lt;','<'))
 }
 chartCache={data:all,key,select}
 select(n)
}
function reportText(n){
 const d=D[Math.floor(n/4)],p=all[n]
 const readings=snowMode?
  [['Snowfall',snowText(p[9])],['Depth',snowText(depthCm(p[10]),true)]]:
  [['Precip.',mm(p[2])]]
 readings.push(['Wind',dir(p)],['Cloud',round(p[5])+'%'],['Pressure',round(p[6])+' hPa'])
 return '<small>'+local(d)+' · '+hh(n%4)+':00 UTC</small><b>'+one(p[1])+' °C</b>'+
  readings.map(([key,v])=>'<span>'+tr(key)+' <strong>'+v+'</strong></span>').join('')
}
function hideReading(){$('tooltip').hidden=true}
{
 const g=$('graph'),tip=$('tooltip')
 const go=n=>{sampleHour=n%4;pick(Math.floor(n/4))}
 function inspect(e,select){
  const box=g.getBoundingClientRect(),u=parseFloat(g.style.getPropertyValue('--dx'))
  const x=(e.clientX-box.left-margin)/u
  if(x<0||!D||!isFinite(x))return hideReading()
  const labels=e.clientY-box.top<(box.width<445?26:40)
  const n=clamp(labels?4*Math.floor(x/4)+1:Math.floor(x),0,all.length-1)
  if(select){if(n!==i*4+sampleHour)go(n);else stop();return}
  if(e.pointerType==='touch')return
  if(!tip.hidden&&tip.dataset.sample===String(n))return
  tip.dataset.sample=n
  tip.innerHTML=reportText(n);tip.hidden=false
  const at=margin+u*(n+.5)
  g.style.setProperty('--cursor',at+'px')
  tip.style.left=clamp(at+tip.offsetWidth+20>box.width?at-tip.offsetWidth-12:at+12,0,box.width-tip.offsetWidth)+'px'
 }
 g.onpointerdown=e=>{if(e.button===0){g.setPointerCapture(e.pointerId);hideReading();inspect(e,true)}}
 g.onpointermove=e=>inspect(e,g.hasPointerCapture(e.pointerId))
 g.onpointerleave=g.onpointercancel=g.onblur=hideReading
 g.onkeydown=e=>{
  if(e.key==='Escape')return hideReading()
  const n=i*4+sampleHour,k={Home:0,End:all.length-1,ArrowLeft:n-1,ArrowRight:n+1,ArrowUp:n+4,ArrowDown:n-4}[e.key]
  if(k!=null){e.preventDefault();go(clamp(k,0,all.length-1))}
 }
}
