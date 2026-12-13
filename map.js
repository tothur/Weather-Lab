// View coordinates are degrees. Longitude wraps so the date line can cross the map.
let view, borders, frame, layerKey, rasters
const labels=[]
let lastRatio,resortMarkers
const wrap=x=>((x+180)%360+360)%360-180
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x))

function focusPlace(fromMap=false){
 const [,lon,lat]=place
 const span=isResort(place)?7:fromMap&&view.span<40?view.span:inside(lon,lat,1)?18:30
 view={lon,lat,span}
 $('scope').selectedIndex=3
 layout.dataset.area=3
}
function mapPreset(){
 const area=$('scope').selectedIndex
 if(area===3)focusPlace()
 else{
  const [w,s,e,n]=F.bounds[area]
  view={lon:(w+e)/2,lat:(s+n)/2,span:e-w,height:n-s}
  layout.dataset.area=area
 }
 draw()
}
function mapHeight(span,lat){
 const canvas=$('map')
 const local=span*canvas.clientHeight/canvas.clientWidth*Math.max(.35,Math.cos(lat*rad))
 const global=clamp((span-40)/320,0,1)
 return Math.min(180,local*(1-global)+span*.5*global)
}
function moveMap(lon,lat,span,height){
 view={lon:wrap(lon),lat:clamp(lat,height/2-90,90-height/2),span,height}
 $('scope').selectedIndex=4
 if(span===360)layout.dataset.area=2
 if(!frame)frame=requestAnimationFrame(draw)
}
// Keep the geographic point under the pointer or pinch midpoint stationary.
function navigate(factor,x=.5,y=.5,toX=x,toY=y){
 const span=clamp(view.span/factor,7,360)
 const height=span===view.span?view.height:mapHeight(span,view.lat)
 moveMap(view.lon+(x-.5)*view.span-(toX-.5)*span,
         view.lat-(y-.5)*view.height+(toY-.5)*height,span,height)
}
function setupMap(){
 resortMarkers=F.catalog.filter(isResort)
 const canvas=$('map')
 $('scope').onchange=mapPreset
 $('centerMap').onclick=()=>{focusPlace();draw()}
 $('zoomIn').onclick=()=>navigate(1.6)
 $('zoomOut').onclick=()=>navigate(1/1.6)
 new ResizeObserver(draw).observe(canvas)
 const keys={'+':()=>navigate(1.6),'=':()=>navigate(1.6),'-':()=>navigate(1/1.6),
  Home:()=>$('centerMap').click(),ArrowLeft:()=>navigate(1,.3,.5,.5,.5),ArrowRight:()=>navigate(1,.7,.5,.5,.5),
  ArrowUp:()=>navigate(1,.5,.3,.5,.5),ArrowDown:()=>navigate(1,.5,.7,.5,.5)}
 canvas.onkeydown=e=>{
  if(!Object.hasOwn(keys,e.key)||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  keys[e.key]()
 }
 canvas.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.metaKey&&!layout.classList.contains('wide'))return
  e.preventDefault()
  const r=canvas.getBoundingClientRect()
  navigate(Math.exp(-clamp(e.deltaY*(e.ctrlKey ? .012 : .003),-.5,.5)),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
 },{passive:false})

 const pointers=new Map()
 let origin,dragged=false
 function gesture(){
  const [a,b=a]=pointers.values()
  return [(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)]
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,e)
  dragged=pointers.size>1
  origin=gesture()
 }
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,e)
  const [x,y,size]=gesture()
  const [prevX,prevY,prevSize]=origin
  if(!dragged&&Math.hypot(x-prevX,y-prevY)<5)return
  dragged=true
  const r=canvas.getBoundingClientRect()
  navigate(size&&prevSize?size/prevSize:1,(prevX-r.left)/r.width,(prevY-r.top)/r.height,
           (x-r.left)/r.width,(y-r.top)/r.height)
  origin=[x,y,size]
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return
  if(pointers.size)origin=gesture()
  else if(!dragged&&e.type==='pointerup')mapPick(e)
 }
 const hint=()=>{
  const how=matchMedia('(pointer:coarse)').matches?
   (layout.classList.contains('wide')?'Drag to pan · Pinch to zoom':'Use two fingers to pan or zoom'):'Drag to pan · Pinch or use + / − to zoom'
  $('mapHint').textContent=how+'. Tap a city or a point in Central Europe to select it.'
 }
 hint()
 new MutationObserver(hint).observe(layout,{attributes:true,attributeFilter:['class']})
}
function mapPick(event){
 const r=$('map').getBoundingClientRect(),px=event.clientX-r.left,py=event.clientY-r.top
 const hit=labels.find(([l,,right,,,X,Y,top])=>
  Math.hypot(X-px,Y-py)<9||(px>=l&&px<=right&&py>=top-2&&py<=top+25))
 const x=wrap(view.lon+(px/r.width-.5)*view.span),y=view.lat-(py/r.height-.5)*view.height
 if(hit)selectPlace(hit[4],true)
 else if(inside(x,y))selectPlace(coordinate(x,y),true)
 else{openPicker();offerCity(x,y)}
}

// The daily snapshot has three overlapping grids. Colorize once per layer/day,
// then pan and zoom the cached images, drawing finer data over the global grid.
function prepareLayer(d){
 const palette=[
 ['#442577','#6654ac','#3c88c0','#83d7dd','#d0edcd','#fbe28a','#f59255','#ce4748','#861947'],
 night?['#172538','#203c56','#235474','#21749b','#189cae','#51c9cf','#91dded','#b5a2ff','#fa9bde']:
 ['#eff4f7','#d7f0eb','#a3e3da','#71d2c8','#49b9c3','#369acc','#3473c5','#414ba7','#762b88'],
 ['#eef4f7','#a1dddd','#54abc7','#32669d','#c89753','#ce6441'],
 ['#437aac','#91b3cd','#c1ccda','#e1e4e6','#fafafa'],
 night?['#172538','#244363','#23699c','#269bc8','#62d1e8','#accffb','#b89afc','#f3abdc']:
 ['#f0f5fa','#cde7fa','#92d9f4','#53b2df','#387bce','#495db9','#713c9f','#ac2f74'],
 night?['#1b2c40','#1a586b','#148d98','#56cecb','#91dcff','#acb4ff','#c48cf9','#ffbbe2']:
 ['#f0f5fa','#bcebe8','#69d0d5','#39a6cf','#3973c0','#5647aa','#853a9e','#bc3175']][L]
 const ticks=[[-60,-30,-20,-10,0,10,20,30,50],[0,.1,.5,1,2,5,10,20,50],[0,10,20,30,50,80],[0,25,50,75,100],[0,.5,1,2,5,10,20,50],[0,2,5,10,25,50,100,200]][L]
 const grad='linear-gradient(to right,'+palette.join(',')+')'
 $('bar').style.background=grad;$('ticks').innerHTML=ticks.map(t=>'<span>'+t+((L===1||L>=4)&&t===ticks.at(-1)?'+':'')+'</span>').join('')
 $('scale').textContent=['2 m temperature (°C)','24 h precipitation (mm)','10 m wind (km/h)','Cloud cover (%)','Est. 24 h snowfall (cm)','Est. snow depth (cm)'][L]
 $('snowLegend').hidden=L<4
 $('snowLegend').textContent=L===4?'Fresh snow estimate · 100 kg/m³':'Snowpack estimate · 300 kg/m³ · Grey indicates unavailable data'
 $('valid').textContent=local(d)+(L===1||L===4?' · 00–00 UTC':' · 12 UTC')
 Array.from($('tabs').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===L))
 const colors=palette.map(v=>v.slice(1).match(/../g).map(x=>parseInt(x,16)))
 const lut=Array.from({length:256},(_,j)=>{
  if(L===5&&j===255)return night?[57,62,73,255]:[192,199,207,255]
  const v=L===0?(j-140)/2:L===1||L===4?Math.expm1(j/36):L===5?depthCm(Math.expm1(j/27)):j
  let k=0
  while(k<ticks.length-2&&v>ticks[k+1])k++
  const f=clamp((v-ticks[k])/(ticks[k+1]-ticks[k]),0,1)
  return [...colors[k].map((q,m)=>q*(1-f)+colors[k+1][m]*f),255]
 })
 rasters=F.bounds.map(([,,,,nx,ny],area)=>{
  const a=document.createElement('canvas')
  a.width=nx;a.height=ny
  const c=a.getContext('2d'),im=c.createImageData(nx,ny),raw=atob(d.maps[area])
  for(let j=0;j<nx*ny;j++){
   im.data.set(lut[raw.charCodeAt(j+L*nx*ny)],j*4)
   if(area!==2){
    const x=j%nx,y=Math.floor(j/nx)
    im.data[j*4+3]=255*Math.min(1,x/3,y/3,(nx-1-x)/3,(ny-1-y)/3)
   }
  }
  c.putImageData(im,0,0)
  return a
 })
}
function draw(){
 if(frame)cancelAnimationFrame(frame)
 frame=0
 const canvas=$('map'),W=canvas.clientWidth,H=canvas.clientHeight
 if(!W||!H||!view)return
 const ratio=Math.min(2,devicePixelRatio)
 if(canvas.width!==round(W*ratio)||canvas.height!==round(H*ratio)){
  canvas.width=round(W*ratio);canvas.height=round(H*ratio)
 }
 const ctx=canvas.getContext('2d')
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
 const key=[i,L,night].join('/')
 if(key!==layerKey){prepareLayer(D[i]);layerKey=key}
 const mode=$('scope').selectedIndex
 const title=mode===3?place[0]:$('scope').value
 canvas.setAttribute('aria-label',[title,$('scale').textContent,$('valid').textContent].join(' · '))
 const {span,lon}=view
 if(mode===3||(mode===4&&lastRatio!==W/H))view.height=mapHeight(span,view.lat)
 lastRatio=W/H
 view.lat=clamp(view.lat,view.height/2-90,90-view.height/2)
 const west=lon-span/2,north=view.lat+view.height/2
 const dx=W/span,dy=H/view.height
 $('zoomIn').disabled=span<=7
 $('zoomOut').disabled=span>=360
 if(!borders){
  borders=new Path2D()
  for(const line of lines){
   let last=999
   for(const [x,y] of line){
    borders[Math.abs(last-x)>180?'moveTo':'lineTo'](x,y)
    last=x
   }
  }
 }
 ctx.imageSmoothingQuality='high'
 ctx.strokeStyle=night&&(L===1||L>=4)?'#e1efff99':'#13283888'
 ctx.lineWidth=span<40?1:.8
 for(const shift of [-360,0,360]){
  if(shift+180<=west||shift-180>=west+span)continue
  for(let j=2;j>=0;j--){
   const [w,s,e,n,nx,ny]=F.bounds[j]
   if(e+shift<west||w+shift>west+span||s>north||n<north-view.height)continue
   ctx.drawImage(rasters[j],.5,.5,nx-1,ny-1,(w+shift-west)*dx,(north-n)*dy,(e-w)*dx,(n-s)*dy)
  }
  const edges=new Path2D()
  edges.addPath(borders,new DOMMatrix([dx,0,0,-dy,(shift-west)*dx,north*dy]))
  ctx.stroke(edges)
 }
 drawCities(ctx,W,H,dx,dy)
}
function mapValue(city){
 if(L===5)return depthCm(snowWater(city[6],i*4+1,true))
 if(L===4){
  let total=0
  for(let j=0;j<4;j++)total+=snowWater(city[6],i*4+j)
  return total
 }
 if(city===place){
  const d=D[i],p=d.points[1]
  return [p[1],d.rain,p[3],p[5]][L]
 }
 const start=(city[6]*F.days.length*4+i*4)*16
 if(L!==1)return packed.getInt16(start+16+2*[0,1,2,4][L],true)/100
 let rain=0
 for(let j=0;j<4;j++)rain+=packed.getInt16(start+j*16+2,true)**2/1e6
 return rain
}
function drawCities(ctx,W,H,dx,dy){
 labels.length=0
 const limit=clamp(round(W*H/27000),5,24)
 const selectedX=W/2+wrap(place[1]-view.lon)*dx,selectedY=H/2-(place[2]-view.lat)*dy
 const short=H<190
 const safeWidth=short?137:55,safeHeight=short?55:137
 const toolsOnLeft=selectedX>W/2&&selectedX<=W&&selectedY>H-safeHeight-36&&selectedY<=H
 const tools=document.querySelector('.map-tools')
 tools.classList.toggle('on-left',toolsOnLeft)
 tools.classList.toggle('horizontal',short)
 function mark(city,selected){
  const [name,x,y]=city
  const X=W/2+wrap(x-view.lon)*dx,Y=H/2-(y-view.lat)*dy
  if(X<0||Y<0||X>W||Y>H)return
  if(!selected&&(X<9||Y<9||X>W-9||Y>H-9))return
  const value=mapValue(city)
  const label=name+' '+(L>=4?snowNumber(value,L===5):(L===1?value.toFixed(1):round(value))+['°','','','%'][L])
  ctx.font=(selected?'650 ':'500 ')+(W<410?11:selected?14:13)+'px system-ui, sans-serif'
  const width=Math.min(W-8,ctx.measureText(label).width+14)
  const left=clamp(X-width/2,4,W-width-4),top=Y<34||(selected&&Y<H-36)?Y+10:Y-30
  const box=[left,Math.min(top,Y-5),left+width,Math.max(top+23,Y+5),city,X,Y,top]
  if(!selected&&box[3]>H-safeHeight&&(toolsOnLeft?left<safeWidth:box[2]>W-safeWidth))return
  if(labels.some(([l,t,r,b])=>box[1]<b+10&&box[3]>t-10&&box[0]<r+12&&box[2]>l-12))return
  labels.push(box)
  ctx.fillStyle=selected?(night?'#f0f7ff':'#142239'):night?'#161c24ed':'#fffffff2'
  ctx.beginPath();ctx.roundRect(left,top,width,23,6);ctx.fill()
  ctx.fillStyle=(selected?!night:night)?'white':'#14191e'
  ctx.fillText(label,left+7,top+16,width-14)
  ctx.beginPath();ctx.arc(X,Y,selected?5:3,0,Math.PI*2)
  ctx.fillStyle=selected?'#1567ec':'#192234';ctx.fill()
  ctx.strokeStyle='white';ctx.lineWidth=selected?2:1.5;ctx.stroke()
 }
 mark(place,true)
 if(view.span<=10){
  for(const city of resortMarkers){
   if(labels.length>=limit)break
   if(city!==place)mark(city,false)
  }
 }
 for(const city of F.catalog){
  if(labels.length>=limit)break
  if(city!==place)mark(city,false)
 }
}
