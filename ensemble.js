// Point forecasts from an independent AIFS ENS cycle. Keep the Single timeline intact.
const ENS=(()=>{
 let run,loading,requested,steps=[],index=0,member=-1
 const pad=n=>String(n).padStart(2,'0')
 const date=(time,options)=>new Date(time).toLocaleDateString(locale(),{timeZone:'UTC',...options})
 function amount(x){
  if(x===0)return '0'
  // Never round a sub-threshold amount up to the threshold shown in the count row.
  const rounded=+x.toFixed(2)
  if(rounded===0)return decimal('<0.01')
  if(x<threshold()&&rounded===threshold())return decimal('<'+rounded)
  return decimal(rounded)
 }
 const threshold=()=>Number($('ensCut').value)
 const median=sorted=>(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2

 function decode(data){
  const {version,cycle,hours,members,coords,series}=data
  if(version!==1||!/^\d{8}(00|06|12|18)$/.test(cycle)||!Number.isInteger(hours)||hours<24||hours>120||hours%6||
     !Array.isArray(members)||members.length<2||members.length>20||new Set(members).size!==members.length||
     !members.every(n=>Number.isInteger(n)&&n>=1&&n<=50)||JSON.stringify(coords)!==JSON.stringify(F.coords))
   throw Error('Incompatible ensemble grid or run')
  const start=Date.UTC(+cycle.slice(0,4),+cycle.slice(4,6)-1,+cycle.slice(6,8),+cycle.slice(8))
  if(new Date(start).toISOString().replace(/\D/g,'').slice(0,10)!==cycle)throw Error('Invalid cycle')
  const bytes=decodeBytes(series),values=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(bytes.length!==coords.length*hours/6*members.length*8)throw Error('Incomplete ensemble')
  for(let offset=0;offset<bytes.length;offset+=8){
   const t=values.getFloat32(offset,true),p=values.getFloat32(offset+4,true)
   if(!Number.isFinite(t)||!Number.isFinite(p)||p<0)throw Error('Invalid member value')
  }
  return {start,hours,members,values}
 }

 function readPoint(city){
  const node=city[6],offsetC=placeTerrain(city)?.offset??0
  const {start,hours,members,values}=run
  return Array.from({length:hours/6},(_,k)=>{
   const end=start+(k+1)*sixHours,day=end-sixHours
   const temp=[],rain=[]
   members.forEach((id,j)=>{
    const offset=((node*hours/6+k)*members.length+j)*8
    temp.push(values.getFloat32(offset,true)-273.15+offsetC)
    rain.push(values.getFloat32(offset+4,true)*1000)
   })
   const sorted=[...temp].sort((a,b)=>a-b)
   return {end,day,temp,rain,rainLow:Math.min(...rain),rainHigh:Math.max(...rain),median:median(sorted),low:sorted[0],high:sorted.at(-1),
    hour:pad(new Date(day).getUTCHours()+6)}
  })
 }

 function freshness(){
  if(!run||mode!=='ensemble')return
  const expired=Date.now()>run.start+run.hours*3600000
  $('ensStatus').textContent=expired?(hu?'Lejárt előrejelzés · Az utolsó elérhető futás':'Forecast period ended · Last available run'):''
 }
 function enter(timestamp){
  requested=timestamp
  member=-1
 }
 async function show(){
  const name=placeName(place)
  $('ensPlace').firstElementChild.textContent=name
  $('ensPlace').title=name
  $('ensPlace').setAttribute('aria-label',tr('Choose location')+' · '+name)
  $('ensRetry').hidden=true
  if(!run){
   $('ensStatus').textContent=hu?'Az Ensemble előrejelzés betöltése…':'Loading ensemble…'
   $('ensContent').hidden=true
   if(loading)return
   try{
    loading=loadSnapshot('ensemble.gz',decode)
    run=await loading
   }catch(error){
    if(mode==='ensemble'){
     $('run').textContent='—'
     $('ensStatus').textContent=hu?'Az Ensemble előrejelzés nem érhető el.':'Ensemble forecast unavailable.'
     $('ensRetry').hidden=false
     console.warn(error)
    }
    return
   }finally{loading=null}
   if(mode!=='ensemble')return
  }
  const {start,hours,members}=run
  $('ensContent').hidden=false
  $('run').textContent=date(start,{day:'numeric',month:'short',year:'numeric'})+' · '+pad(new Date(start).getUTCHours())+' UTC'
  freshness()
  steps=readPoint(place)
  if(requested!=null){
   index=clamp(round((requested-start)/sixHours)-1,0,steps.length-1)
   requested=null
  }
  const cut=threshold()||1
  $('ensCut').replaceChildren(...[.1,1,5,10].map(v=>new Option(decimal(v)+' mm',v,false,v===cut)))
  $('ensMeta').textContent=members.length+(hu?' tag / ':' members / ')+hours+' h / '+(hu?'6 óránként':'6 h steps')+' / UTC'
  const terrain=placeTerrain(place)
  if(terrain)$('ensMeta').textContent+=' · '+terrain.site+' m'
  $('ensMeta').dataset.cycle='AIFS ENS 2.0 · '+$('run').textContent
  const dates=$('ensDates')
  dates.hidden=steps.length<=4
  dates.replaceChildren()
  if(!dates.hidden){
   steps.forEach((s,k)=>{
    if(k&&s.hour!=='06')return
    const button=document.createElement('button')
    button.textContent=date(s.day,{day:'numeric',month:'short'})
    button.dataset.first=k
    button.onclick=()=>{
     const last=Math.min(steps.length-1,k+(24-Number(s.hour))/6)
     select(clamp(k+round((Number(steps[index].hour)-Number(s.hour))/6),k,last))
     const scroll=$('ensScroll')
     scroll.scrollLeft=(k+last+1)*.5*$('ensTrack').clientWidth/steps.length-scroll.clientWidth/2
     reveal()
    }
    dates.append(button)
   })
  }
  $('ensTrack').classList.toggle('dense',steps.length>6)
  $('ensTrack').classList.toggle('oneDay',steps[0].hour==='06'&&steps.length===4)
  $('ensCounts').style.setProperty('--member-width',members.length*32+'px')
  $('ensTrack').style.minWidth=steps.length*Math.max(62,members.length*7+14)+'px'
  $('ensTimes').replaceChildren(...steps.map((s,k)=>{
   const b=document.createElement('button')
   const day=date(s.day,{day:'numeric',month:'short'})
   b.innerHTML='<small>'+day+'</small><span>'+s.hour+' <em>UTC</em></span>'
   b.onclick=()=>select(k)
   return b
  }))
  $('ensCounts').replaceChildren(...steps.map((s,k)=>{
   const cell=document.createElement('div')
   cell.onclick=()=>select(k)
   return cell
  }))
  counts()
  select(index)
 }

 function counts(){
  for(const [k,s] of steps.entries()){
   const n=s.rain.filter(x=>x>=threshold()).length
   const total=run.members.length
   $('ensCounts').children[k].innerHTML='<b>'+n+'<span>/'+total+'</span></b><i>'+
    s.rain.map(x=>'<span class="'+(x>=threshold()?'wet':'')+'"></span>').join('')+'</i>'
   $('ensTimes').children[k].setAttribute('aria-label',date(s.day,{day:'numeric',month:'long'})+' '+s.hour+' UTC · '+
    tr('Median')+' '+one(s.median)+' °C · '+tr('Precipitation')+' '+n+'/'+total+' ≥ '+decimal(threshold())+' mm')
  }
 }
 function reveal(){
  const el=$('ensScroll'),w=$('ensTrack').clientWidth/steps.length
  if(index*w<el.scrollLeft-1||(index+1)*w>el.scrollLeft+el.clientWidth+1)
   el.scrollLeft=(index+.5)*w-el.clientWidth/2
 }
 function select(k,highlight=-1,scroll=true){
  index=clamp(k,0,steps.length-1)
  member=highlight
  const s=steps[index]
  $('ensDay').textContent=date(s.day,{weekday:'long',day:'numeric',month:'long'})
  $('ensLead').textContent='T+'+(index+1)*6
  for(const button of $('ensDates').children){
   const start=+button.dataset.first
   button.setAttribute('aria-pressed',start<=index&&index-start<=(24-Number(steps[start].hour))/6)
  }
  $('ensPrev').disabled=index===0
  $('ensNext').disabled=index===steps.length-1
  $('ensInterval').textContent=pad(+s.hour-6)+'–'+s.hour+' UTC'
  for(const [j,button] of Array.from($('ensTimes').children).entries()){
   button.setAttribute('aria-pressed',j===index)
   button.tabIndex=j===index?0:-1
   $('ensCounts').children[j].classList.toggle('chosen',j===index)
  }
  const clock=new Intl.DateTimeFormat(locale(),{timeZone:place[3],hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short',day:'numeric',month:'short'})
  const minRain=amount(s.rainLow),maxRain=amount(s.rainHigh)
  const values=[
   [s.hour+' UTC',clock.format(s.end)],
   [tr('Median'),one(s.median)+'°C'],
   ['Min–max',one(s.low)+' – '+one(s.high)+'°C'],
   [tr('Precipitation'),(minRain===maxRain?minRain:minRain+' – '+maxRain)+' mm']
  ]
  if(member>=0)values.splice(1,3,[tr('Member'),pad(run.members[member])],[tr('Temperature'),one(s.temp[member])+'°C'],[tr('Precipitation'),amount(s.rain[member])+' mm'])
  $('ensReadout').innerHTML=values.map(([label,value])=>'<div>'+label+' <b>'+value+'</b></div>').join('')
  if($('ensDetails').open)readings()
  if(scroll)reveal()
  draw()
 }

 function readings(){
  const s=steps[index]
  $('ensValues').innerHTML=run.members.map((id,j)=>'<div><span>'+tr('Member')+' '+pad(id)+'</span><b>'+one(s.temp[j])+'°C</b><b>'+amount(s.rain[j])+' mm</b></div>').join('')
 }

 // Keep the precipitation scale fixed while changing the count threshold.
 function scale(rain){
  const values=steps.flatMap(s=>rain?s.rain:s.temp)
  const min=rain?0:Math.min(...values)-.4,max=rain?Math.max(.1,...values):Math.max(...values)+.4
  const raw=(max-min)/5,power=10**Math.floor(Math.log10(raw))
  const tick=[1,2,2.5,5,10].find(x=>x*power>=raw)*power
  const lo=Math.floor(min/tick),hi=Math.ceil(max/tick)
  return Array.from({length:hi-lo+1},(_,j)=>+(tick*(lo+j)).toFixed(3))
 }

 function geometry(width){
  const n=run.members.length,cell=width/steps.length
  const gap=Math.min(32,(cell-14)/n)
  return {cell,gap,x:(k,j)=>(k+.5)*cell+(j-(n-1)/2)*gap}
 }
 function plotRow(rain,colors){
  const canvas=$(rain?'ensRain':'ensTemp'),setup=canvasSize(canvas)
  if(!setup)return
  const [ctx,w,h]=setup,{cell,gap,x}=geometry(w)
  const ticks=scale(rain),bottom=h-21,top=rain?30:21
  const y=v=>bottom-(v-ticks[0])/(ticks.at(-1)-ticks[0])*(bottom-top)
  const axis=$(rain?'ensMillimetres':'ensDegrees')
  const grid=ticks.map(v=>'<span style="top:'+y(v)+'px">'+decimal(v)+'</span>').join('')
  if(axis.dataset.grid!==grid){axis.innerHTML=grid;axis.dataset.grid=grid}
  const line=(x1,y1,x2,y2,c,width=1)=>{
   ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath()
   ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
  }
  const dot=(a,b,r,fill,stroke)=>{
   ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
   ctx.lineWidth=r<4 ? .75 : 1.3;ctx.strokeStyle=stroke;ctx.stroke()
  }
  ctx.fillStyle=colors.focus
  ctx.fillRect(cell*index,0,cell,h)
  steps.forEach((s,k)=>line(k*cell,0,k*cell,h,s.hour==='06'?colors.rule:colors.line))
  ticks.forEach(v=>line(0,y(v),w,y(v),v===0?colors.rule:colors.line))
  if(rain){
   // Each total covers one distinct six-hour window. Never interpolate totals.
   ctx.save()
   ctx.fillStyle=colors.rain
   steps.forEach((s,k)=>{
    const left=k*cell+3,right=(k+1)*cell-3
    const high=y(s.rainHigh),low=y(s.rainLow)
    ctx.globalAlpha=.28
    ctx.fillRect(left,high,right-left,low-high)
    ctx.globalAlpha=.9
    line(left,high,right,high,colors.rain,1.5)
    if(low!==high)line(left,low,right,low,colors.rain,1.5)
   })
   ctx.restore()
  }
  if(rain&&threshold()<=ticks.at(-1)){
   ctx.setLineDash([5,5]);ctx.globalAlpha=.85
   line(0,y(threshold()),w,y(threshold()),colors.rain,1.2)
   ctx.setLineDash([]);ctx.globalAlpha=1
   if(x(0,0)>58){
    const label=decimal(threshold())+' mm'
    ctx.font='500 12px Plex,monospace'
    ctx.textAlign='left';ctx.fillStyle=colors.rain
    ctx.fillText(label,6,y(threshold())-6,Math.max(24,x(0,0)-14))
   }
  }
  if(!rain){
   // Use horizontal tangents at each six-hour sample. Delay a narrowing
   // edge just enough to enclose horizontally offset member dots.
   const last=run.members.length-1
   const center=k=>(k+.5)*cell
   function hold(k,dir,field){
    if(field==='median')return 0
    const base=steps[k][field],delta=steps[k+dir][field]-base
    if(field==='low'?delta<=0:delta>=0)return 0
    let extent=0
    steps[k].temp.forEach((v,j)=>{
     const offset=dir*(x(k,j)-center(k))
     if(offset<=0)return
     const t=offset/cell
     if((v-base)/delta<t*t*(3-2*t))extent=Math.max(extent,offset)
    })
    return extent
   }
   function trace(field,dir){
    let k=dir===1?0:steps.length-1
    ctx.lineTo(x(k,dir===1?0:last),y(steps[k][field]))
    for(;k+dir>=0&&k+dir<steps.length;k+=dir){
     const next=k+dir
     const a=center(k)+dir*hold(k,dir,field)
     const b=center(next)-dir*hold(next,-dir,field)
     const from=y(steps[k][field]),to=y(steps[next][field])
     const dx=(b-a)/3
     ctx.lineTo(a,from)
     ctx.bezierCurveTo(a+dx,from,b-dx,to,b,to)
    }
    ctx.lineTo(x(k,dir===1?last:0),y(steps[k][field]))
   }
   ctx.save()
   ctx.beginPath()
   trace('high',1)
   trace('low',-1)
   ctx.closePath()
   ctx.fillStyle=colors.accent
   ctx.globalAlpha=.32
   ctx.fill()
   ctx.strokeStyle=colors.accent
   ctx.globalAlpha=.82
   ctx.lineWidth=1.3
   ctx.lineJoin='round'
   ctx.stroke()
   ctx.restore()
   ctx.save()
   ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath()
   trace('median',1)
   ctx.strokeStyle=colors.ink;ctx.lineWidth=2.2;ctx.stroke()
   ctx.restore()
  }
  const radius=Math.min(6.5,gap*.405)
  steps.forEach((s,k)=>{
   const series=rain?s.rain:s.temp
   series.forEach((v,j)=>{
    const a=x(k,j),b=y(v),active=member===j
    const color=rain?colors.rain:colors.accent
    ctx.globalAlpha=member>=0&&!active ? .36 : 1
    if(rain){
     const width=Math.min(16,gap*.52)
     ctx.fillStyle=color
     ctx.globalAlpha*=v>=threshold() ? .68 : .27
     ctx.fillRect(a-width/2,b,width,bottom-b)
     ctx.globalAlpha=member>=0&&!active ? .36 : 1
     if(v>0)line(a,b,a,bottom,color,Math.min(2,gap*.25))
     if((gap>=30&&v>0)||(k===index&&active)){
      ctx.font='500 13px Plex,monospace';ctx.textAlign='center'
      const label=amount(v),width=ctx.measureText(label).width+2
      const center=clamp(a,width/2,w-width/2)
      ctx.strokeStyle=colors.paper;ctx.lineWidth=3
      ctx.strokeText(label,center,b-12,gap>=30?gap-1:width)
      ctx.fillStyle=color;ctx.fillText(label,center,b-12,gap>=30?gap-1:width)
     }
    }
    dot(a,b,radius,rain&&v===0?colors.paper:color,active?colors.ink:rain&&v===0?color:colors.paper)
    ctx.globalAlpha=1
   })
  })
 }
 function draw(){
  if(mode!=='ensemble'||!steps.length)return
  const style=getComputedStyle(document.body)
  const colors=Object.fromEntries(['ink','paper','focus','accent','rain','line','rule'].map(key=>[key,style.getPropertyValue('--'+key)]))
  plotRow(false,colors);plotRow(true,colors)
 }
 function wire(){
  $('ensPlace').onclick=openPicker
  $('ensDetails').ontoggle=()=>{if($('ensDetails').open)readings()}
  $('ensRetry').onclick=show
  $('ensPrev').onclick=()=>select(index-1)
  $('ensNext').onclick=()=>select(index+1)
  $('ensCut').onchange=()=>{counts();select(index)}
  $('ensView').onkeydown=e=>{
   if(!steps.length||e.target.closest('select,details')||e.metaKey||e.altKey||e.ctrlKey)return
   const next={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:steps.length-1}[e.key]
   if(next==null)return
   e.preventDefault();select(next);$('ensTimes').children[index].focus({preventScroll:true})
  }
  for(const canvas of [$('ensTemp'),$('ensRain')]){
   const point=e=>{
    const {left,width}=canvas.getBoundingClientRect(),px=e.clientX-left
    const {cell,gap,x}=geometry(width)
    const k=clamp(Math.floor(px/cell),0,steps.length-1)
    const j=round((px-x(k,0))/gap)
    const highlight=j>=0&&j<run.members.length?j:-1
    if(index!==k||member!==highlight)select(k,highlight,false)
   }
   canvas.onpointermove=e=>{if(e.pointerType==='mouse')point(e)}
   canvas.onpointerleave=e=>{if(e.pointerType==='mouse'&&member>=0)select(index,-1,false)}
   canvas.onclick=point
  }
  new ResizeObserver(()=>{if(mode==='ensemble'&&steps.length){draw();reveal()}}).observe($('ensTemp'))
  document.fonts.ready.then(draw)
 }
 return {enter,show,draw,wire,freshness}
})()
