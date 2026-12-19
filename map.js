// View coordinates are degrees. Longitude wraps so the date line can cross the map.
let view, borders, frame, layerKey, rasters
const labels=[]
let lastRatio,resortMarkers
const wrap=x=>((x+180)%360+360)%360-180
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x))

let mapArea
function setArea(area,force=false){
 if(!force&&mapArea===area)return
 mapArea=area
 let label=hu?'Egyéni nézet':'Custom view'
 for(const button of $('areas').querySelectorAll('button')){
  const active=+button.dataset.preset===area
  button.setAttribute('aria-pressed',active)
  if(active)label=button.querySelector('span').firstChild.textContent
 }
 $('scope').querySelector('b').textContent=label
 $('scope').setAttribute('aria-label',tr('Map area')+' · '+label)
}
function focusPlace(fromMap=false){
 const [,lon,lat]=place
 const span=isResort(place)?7:fromMap&&view.span<40?view.span:inside(lon,lat,1)?29:38
 view={lon,lat,span}
 $('localArea').textContent=placeName(place)
 setArea(3)
 layout.dataset.area=3
}
function mapPreset(area){
 setArea(area)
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
 setArea(4)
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
 $('scope').disabled=false
 setupChoice('scope',b=>mapPreset(+b.dataset.preset))
 $('centerMap').onclick=()=>{focusPlace();draw()}
 $('zoomIn').onclick=()=>navigate(1.6)
 $('zoomOut').onclick=()=>navigate(1/1.6)
 new ResizeObserver(()=>{
  if(mode==='region'&&(canvas.clientWidth!==mapGrid?.width||canvas.clientHeight!==mapGrid?.height))draw()
 }).observe(canvas)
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
  $('mapHint').textContent=tr(how)+(hu?'. Válassz várost vagy érints meg egy pontot Közép-Európában.':'. Tap a city or a point in Central Europe to select it.')
 }
 hint()
 document.addEventListener('languagechange',hint)
 new MutationObserver(hint).observe(layout,{attributes:true,attributeFilter:['class']})
}
function mapPick(event){
 const r=$('map').getBoundingClientRect(),px=event.clientX-r.left,py=event.clientY-r.top
 const hit=labels.find(([l,,right,,,X,Y,top])=>
  Math.hypot(X-px,Y-py)<9||(px>=l&&px<=right&&py>=top-2&&py<=top+31))
 const x=wrap(view.lon+(px/r.width-.5)*view.span),y=view.lat-(py/r.height-.5)*view.height
 if(hit)selectPlace(hit[4],true)
 else if(inside(x,y))selectPlace(coordinate(x,y),true)
 else{openPicker();offerCity(x,y)}
}

const scales=[
 [[-40,-30,-20,-10,0,10,20,30,40],['d6b8ff','8e49f9','4827bc','0f21b0','004cf1','00bcdf','ff9955','ff3034','a40059']],
 [[0,.1,.5,1,2,5,10,20,50],['10132a','1e2372','253acf','006ded','00bddc','38efc2','f6ed85','ff9038','fe3976']],
 [[0,5,10,15,20,30,40,60,80],['121035','3c2197','6534df','3059e6','0587de','23ddd6','e6f898','ffa833','ed3366']],
 [[0,20,40,60,80,100],['070e48','1431aa','2665db','73acfb','accdfd','e9fcff']],
 [[0,.1,.5,1,2,5,10,20,50],['14162c','252d70','3432c0','2465ee','1ca0ff','64deff','b6f9ff','ffe9fb','ffa1ec']],
 [[0,2,5,10,25,50,100,200],['161637','4931b4','2458f5','1cabea','0fd9df','a0fcff','ffe3ff','ff80cc']]
]
let ramp
const ramps=new Map()
function layerScale(){
 return mode==='region'&&L===0?thermal:scales[L]
}
// Uneven tick intervals must match the renderer, including on the snow layers.
function scaleIndex(ticks,v){
 let k=0
 while(k<ticks.length-2&&v>ticks[k+1])k++
 return clamp(k+(v-ticks[k])/(ticks[k+1]-ticks[k]),0,ticks.length-1)
}
function positionMark(el,v,label){
 el.hidden=!Number.isFinite(v)
 if(el.hidden)return
 const [ticks]=layerScale()
 el.style.left=100*scaleIndex(ticks,v)/(ticks.length-1)+'%'
 el.title=label+' · '+value(v,L)+' '+units[L]
}
function prepareLayer(){
 const [ticks,palette]=layerScale(),n=ticks.length-1
 const colors=palette.map(v=>v.match(/../g).map(x=>parseInt(x,16)))
 const blend=t=>{
  const k=clamp(Math.floor(t),0,n-1),f=clamp(t-k,0,1)
  return colors[k].map((v,m)=>round(v+(colors[k+1][m]-v)*f))
 }

 $('bar').style.background='linear-gradient(to right,'+palette.map((t,j)=>'#'+t+' '+(100*j/n)+'%'+(mode!=='region'&&L===0&&j===5?',#b7e4ed 68.75%':'')).join(',')+')'
 $('ticks').innerHTML=ticks.map((t,j)=>'<span>'+decimal(t)+(j===n&&L!==3?'+':'')+'</span>').join('')
 const hours=currentFrame?6:24
 $('scale').textContent=hu?['Hőmérséklet 2 m-en (°C)',hours+' órás csapadék (mm)','Szél 10 m-en (km/h)','Felhőzet (%)','Friss hó (cm / '+hours+' óra)','Becsült hóvastagság (cm)'][L]:['2 m temperature (°C)','24 h precipitation (mm)','10 m wind (km/h)','Cloud cover (%)','Est. 24 h snowfall (cm)','Est. snow depth (cm)'][L].replace('24 h',currentFrame?'6 h':'24 h')
 $('valid').textContent=mapDate()+(!currentFrame&&(L===1||L===4)?' · 00–00 UTC':' · '+mapUTC())
 $('streams').title=$('flow').title=(hu?'Szél 10 m-en · ':'10 m wind flow · ')+mapUTC()
 if(dailyFallback&&!currentFrame)$('valid').textContent+=(hu?' · Napi nézet':' · Daily fallback')
 const source=activeMap()
 $('snowLegend').hidden=L<4
 $('snowLegend').textContent=L===4?tr('Fresh snow estimate · 100 kg/m³'):tr('Snowpack estimate · 300 kg/m³ · Grey indicates unavailable data')
 Array.from($('tabs').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===L))
 // A single linear lookup in physical units keeps per-pixel rendering cheap.
 // Use finer steps below 1 mm. Only the displayed color saturates at 50.
 const totals=L===1||L===4
 const key=layerScale()
 ramp=ramps.get(key)
 if(!ramp){
  ramp=Array.from({length:totals?5901:256*32},(_,idx)=>{
   const j=idx/32,v=totals?(idx<=1000?idx/1000:(idx-900)/100):L===0?(j-140)/2:L===5?depthCm(Math.expm1(j/27)):j
   const t=Math.min(scaleIndex(ticks,v),n-.0001)
   const [r,g,b]=mode!=='region'&&L===0&&t>5&&t<6 ? (t<=5.5?colors[5]:colors[6]).map((v,m)=>round(v+(1-Math.abs(2*t-11))*([183,228,237][m]-v))):blend(t)
   return [r,g,b]
  })
  ramps.set(key,ramp)
 }
 rasters=F.bounds.map(([w,s,e,n,nx,ny],j)=>{
  if(j===0)return nativeRegion(w,s,e,n)
  const count=nx*ny
  // Decode just one plane, even when its byte offset is not a base64 boundary.
  const start=L*count,skip=start%3
  const raw=atob(source.maps[j].slice(4*Math.floor(start/3),4*Math.ceil((start+count)/3)))
  let values
  if(j===2&&totals&&source.half){
   const half=atob(source.half[L===1?0:1])
   const width=nx*2-1,height=ny*2-1
   values=new Float32Array(width*height)
   let a=0,b=ny*(nx-1)
   for(let y=0;y<height;y++){
    const row=y*width
    for(let x=0;x<width-1;x++){
     const code=y%2?half.charCodeAt(b++):x%2?half.charCodeAt(a++):raw.charCodeAt(skip+y/2*nx+x/2)
     values[row+x]=amount[code]
    }
    values[row+width-1]=values[row]
   }
   nx=width;ny=height
  }else{
   values=totals?new Float32Array(count):new Uint8Array(count)
   for(let k=0;k<count;k++){
    const code=raw.charCodeAt(skip+k)
    values[k]=totals?amount[code]:code
   }
  }
  return {w,s,e,n,nx,ny,values,dx:(nx-1)/(e-w),dy:(ny-1)/(n-s)}
 })
}
// The coordinate picker already contains every Central European AIFS node
// plus a one-degree halo. Longitude spacing changes on each latitude ring.
let rings
function nativeRegion(w,s,e,n){
 if(!rings){
  rings=[]
  F.coords.forEach(([lon,lat],node)=>{
   if(lon<w-1||lon>e+1||lat<s-1||lat>n+1)return
   if(rings.at(-1)?.lat!==lat)rings.push({lat,west:lon,nodes:[]})
   rings.at(-1).nodes.push(node)
  })
  for(const r of rings){
   r.dx=(r.nodes.length-1)/(F.coords[r.nodes.at(-1)][0]-r.west)
   r.values=new Float32Array(r.nodes.length)
  }
 }
 for(const r of rings){
  for(let j=0;j<r.nodes.length;j++){
   const v=nodeValue(r.nodes[j])
   r.values[j]=L===0?2*v+140:L===5?(v==null?-1:27*Math.log1p(v*3)):v
  }
 }
 return {w,s,e,n,dy:(rings.length-1)/(rings[0].lat-rings.at(-1).lat)}
}
function ringValue(r,lon){
 const x=(lon-r.west)*r.dx,k=x|0,t=x-k
 return r.values[k]*(1-t)+r.values[k+1]*t
}
function nativeValue(lon,lat,dy){
 const j=((rings[0].lat-lat)*dy)|0,a=rings[j],b=rings[j+1]
 const f=(a.lat-lat)/(a.lat-b.lat)
 if(L===5){
  const r=f<.5?a:b
  return r.values[round((lon-r.west)*r.dx)]
 }
 return ringValue(a,lon)*(1-f)+ringValue(b,lon)*f
}
const amount=Float32Array.from({length:256},(_,j)=>Math.expm1(j/36))
const missingColor=[145,148,157]
function mapColor(v){
 if(v<0)return missingColor
 return ramp[L===1||L===4?(v<1?round(v*1000):Math.min(5900,900+round(v*100))):round(v*32)]
}
// Both projections sample the same nested fields. Interpolate amounts after
// decoding, keep depth masks discrete and blend only the outer cell at seams.
function sampleMap(lon,lat){
 let v=0,remaining=1
 const local=rasters[0]
 if(lon>=local.w&&lon<=local.e&&lat>=local.s&&lat<=local.n){
  const weight=Math.min(1,3*Math.min(lon-local.w,local.e-lon,lat-local.s,local.n-lat))
  const q=nativeValue(lon,lat,local.dy)
  if(weight===1||L===5)return q
  v=weight*q
  remaining=1-weight
 }
 for(let area=1;area<3;area++){
  if(area===2&&L===0)return v+remaining*lerpWind(0,(lon<0?lon+360:lon)*2,(90-lat)*2)
  const g=rasters[area]
  if(lon<g.w||lon>g.e||lat>g.n||lat<g.s)continue
  const x=(lon-g.w)*g.dx,y=(g.n-lat)*g.dy
  const alpha=area===2?1:Math.min(1,x,y,g.nx-1-x,g.ny-1-y)
  const a=g.values
  if(L===5){
   if(alpha<.5)continue
   const depth=a[round(y)*g.nx+round(x)]
   return depth===255?-1:depth
  }
  const col=Math.min(x|0,g.nx-2),row=Math.min(y|0,g.ny-2)
  const k=row*g.nx+col,b=k+g.nx,t=x-col,f=y-row
  const q=(a[k]*(1-t)+a[k+1]*t)*(1-f)+(a[b]*(1-t)+a[b+1]*t)*f
  v+=remaining*alpha*q
  if(alpha===1)return v
  remaining*=1-alpha
 }
 return v
}
function field(ctx,width,height,west,north){
 const size=Math.min(1.5,Math.sqrt(1500000/(width*height)),Math.max(1,devicePixelRatio))
 const w=round(width*size),h=round(height*size)
 const key=[mapKey(),L,w,h,width,height,west,north,view.span,view.height].join('/')
 if(mapGrid?.key===key){
  ctx.drawImage(mapGrid.base,0,0,width,height)
  return
 }
 if(mapGrid?.w!==w||mapGrid?.h!==h){
  const base=document.createElement('canvas')
  base.width=w;base.height=h
  mapGrid={w,h,base,field:new Float32Array(w*h),im:new ImageData(w,h)}
 }
 Object.assign(mapGrid,{key,width,height,west,north})
 const {field,base,im}=mapGrid,cc=base.getContext('2d'),pixels=im.data
 const longitude=Float64Array.from({length:w},(_,x)=>wrap(west+(x+.5)*view.span/w))
 for(let y=0;y<h;y++){
  const lat=north-(y+.5)*view.height/h
  for(let x=0;x<w;x++){
   const j=y*w+x,k=j*4
   field[j]=sampleMap(longitude[x],lat)
   const col=mapColor(field[j])
   pixels[k]=col[0];pixels[k+1]=col[1];pixels[k+2]=col[2];pixels[k+3]=255
  }
 }
 cc.putImageData(im,0,0);ctx.drawImage(base,0,0,width,height)
}
const thermal=[[-40,-12,-5,0,4,8,13,22,40],['c1abff','a15def','5526cd','1b35cc','0078dd','24c6d1','ffb47c','ff4a42','a30853']]
let mapGrid,showFlow=true,showCities=true
function surface(ctx,W,H,west,north,dx,dy){
 const grids=[1,2,5,10,15,30,45,90],spacing=grids.find(d=>d>=view.span/8)||90
 ctx.save()
 ctx.font='500 10px Plex,monospace';ctx.lineWidth=.6;ctx.strokeStyle='#fff5';ctx.fillStyle='#fffd';ctx.setLineDash([2,5])
 ctx.shadowColor='#080c22';ctx.shadowBlur=3
 ctx.beginPath()
 for(let n=Math.ceil(west/spacing)*spacing;n<west+view.span;n+=spacing){
  const x=(n-west)*dx
  ctx.moveTo(x,0);ctx.lineTo(x,H)
  if(x>45&&x<W-38)ctx.fillText(Math.abs(wrap(n))+'°'+(wrap(n)<0?tr('W'):tr('E')),x+5,16)
 }
 for(let n=Math.floor(north/spacing)*spacing;n>north-view.height;n-=spacing){
  const y=(north-n)*dy
  ctx.moveTo(0,y);ctx.lineTo(W,y)
  if(y>32&&y<H-44)ctx.fillText(Math.abs(n)+'°'+(n<0?tr('S'):tr('N')),7,y-5)
 }
 ctx.stroke();ctx.restore()
 isotherm(ctx,W,H)
 const jet=jetField()
 if(dragDay||(jetsOn?!jet:!showFlow))return
 // Project the same instantaneous east/north velocities used on the globe.
 const velocity=(x,y)=>{
  const lat=north-y/dy,lon=((west+x/dx+720)%360)*2
  if(Math.abs(lat)>89.5)return [0,0]
  const [u,v]=jet?jetVector(jet,lon/2,lat):
   [(lerpWind(plane,lon,(90-lat)*2)-128)/2,(lerpWind(plane*2,lon,(90-lat)*2)-128)/2]
  const a=u/Math.cos(lat*rad),b=-v*dy/dx,z=Math.hypot(a,b)
  const speed=Math.hypot(u,v)
  if(z<.2)return [0,0]
  return [a/z*Math.sqrt(speed),b/z*Math.sqrt(speed)]
 }
 ctx.save()
 let seed=73727
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const paths=Array.from({length:6},()=>new Path2D())
 const tips=new Path2D()
 const areaPerSeed=jet?clamp(780*75/view.span,255,780):190
 for(let j=0;j<W*H/areaPerSeed;j++){
  let x=rand()*W,y=rand()*H
  for(let k=0;k<18;k++){
   const [u,v]=velocity(x,y),path=paths[Math.floor(k/3)]
   if(!u&&!v)break
   path.moveTo(x,y);x+=u;y+=v;path.lineTo(x,y)
   if(jet&&k===12){
    tips.moveTo(x-.7*u-.4*v,y-.7*v+.4*u)
    tips.lineTo(x,y)
    tips.lineTo(x-.7*u+.4*v,y-.7*v-.4*u)
   }
   if(x<0||x>W||y<0||y>H)break
  }
 }
 ctx.lineCap='round'
 if(jet){
  ctx.lineWidth=3
  ctx.strokeStyle='rgba(4,17,50,.5)'
  for(const path of paths)ctx.stroke(path)
  ctx.stroke(tips)
  ctx.lineWidth=1.3
  paths.forEach((path,j)=>{ctx.strokeStyle='rgba(110,255,255,'+(.3+.12*j)+')';ctx.stroke(path)})
  ctx.strokeStyle='#e0ffff'
  ctx.stroke(tips)
 }else paths.forEach((path,j)=>{ctx.lineWidth=.45+.075*j;ctx.strokeStyle='rgba(255,255,255,'+(.065+.043*j)+')';ctx.stroke(path)})
 ctx.restore()
}
function drawCities(ctx,W,H,dx,dy){
 labels.length=0
 const compact=W<520
 const kmPerPx=111.195*Math.cos(view.lat*rad)/dx
 const km=[1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(n=>n<kmPerPx*W*.17).pop()
 if(km){
  const x=18,y=H-18
  ctx.save();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.fillStyle='white';ctx.shadowColor='#000';ctx.shadowBlur=3
  ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x,y);ctx.lineTo(x+km/kmPerPx,y);ctx.lineTo(x+km/kmPerPx,y-5);ctx.stroke()
  ctx.font='500 11px Plex,monospace';ctx.fillText(km+' km',x,y-10);ctx.restore()
 }
 const limit=clamp(round(W*H/38400),5,30)
 function mark(city,selected=false){
  const [,lon,lat]=city,name=placeName(city),X=W/2+wrap(lon-view.lon)*dx,Y=H/2-(lat-view.lat)*dy
  if(X<5||Y<5||X>W-5||Y>H-5)return
  const v=mapValue(city),str=value(v,L)+(v==null?'':L===0?'°':L===3?'%':'')
  ctx.font=selected?'500 '+(compact?11:13)+'px Orbit,Inter':'550 '+(compact?11:13)+'px Inter,Arial'
  const title=selected?name.toUpperCase():name
  const tw=ctx.measureText(title).width
  const number='500 '+(compact?11:13)+'px Plex, monospace'
  const face=ctx.font
  ctx.font=number
  const nw=ctx.measureText(str).width
  const width=Math.min(W-20,tw+nw+(selected?29:9)),h=selected?29:21
  let left=selected?X+25:X+7,top=Y-h/2
  if(selected)top=Y>76?Y-51:Y+23
  if(left+width>W-8)left=X-width-(selected?24:7)
  left=clamp(left,7,W-7-width)
  const box=[Math.min(left,X-5),Math.min(top-3,Y-6),Math.max(left+width,X+6),Math.max(top+h,Y+7),city,X,Y,top]
  if(!selected&&(box[1]<25||box[3]>H-14||(box[2]>W-66&&box[3]>H-188)||(box[0]<W*.2&&box[3]>H-48)))return
  if(labels.some(([l,t,r,b])=>box[1]<b+10&&box[3]>t-10&&box[0]<r+12&&box[2]>l-12))return
  labels.push(box)
  ctx.save()
  const lime='#e0ff2d'
  if(selected){
   ctx.strokeStyle=lime;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(clamp(X,left,left+width),top+h/2);ctx.stroke()
   ctx.fillStyle=lime;ctx.fillRect(left,top,width,h)
  }
  ctx.beginPath();ctx.arc(X,Y,selected?10:3.3,0,turn)
  ctx.fillStyle='#061127';ctx.fill();ctx.strokeStyle=selected?lime:'#fff';ctx.lineWidth=1.6;ctx.stroke()
  if(selected){ctx.beginPath();ctx.arc(X,Y,5,0,turn);ctx.fillStyle=lime;ctx.fill()}
  ctx.font=face;ctx.textBaseline='middle'
  ctx.fillStyle=selected?'#080913':'white'
  const tx=left+(selected?10:1),ty=top+h/2+1
  if(!selected){ctx.lineJoin='round';ctx.lineWidth=3.2;ctx.strokeStyle='#071329b0';ctx.shadowColor='#071330';ctx.shadowBlur=3;ctx.strokeText(title,tx,ty)}
  ctx.fillText(title,tx,ty,width-nw-(selected?27:7))
  ctx.font=number;ctx.textAlign='right'
  if(!selected)ctx.strokeText(str,left+width,ty)
  ctx.fillText(str,left+width-(selected?10:0),ty)
  ctx.restore()
 }
 mark(place,true)
 if(showCities){
  if(view.span<=10)for(const city of resortMarkers){if(labels.length>=limit)break;if(city!==place)mark(city)}
  for(const city of F.catalog){if(labels.length>=limit)break;if(city!==place)mark(city)}
 }
 clearProbe()
}
function clearProbe(){
 $('probeMark').hidden=true
 const c=$('mapCursor');c.getContext('2d').clearRect(0,0,c.width,c.height)
 $('probe').textContent=showFlow&&!jetsOn?(hu?'Szél 10 m-en / ':'10 m wind  /  ')+mapUTC():tr('Move to sample')
}
function wireMap(){
 $('freeze').onclick=()=>{$('freeze').setAttribute('aria-pressed',freezing=!freezing);draw()}
 $('names').onclick=()=>{$('names').setAttribute('aria-pressed',showCities=!showCities);draw()}
 $('streams').onclick=()=>{showFlow=jetsOn||!showFlow;setJets(false)}
 $('map').addEventListener('pointerleave',clearProbe)
 $('map').addEventListener('pointermove',e=>{
  if(!activeMap()||!mapGrid||e.buttons||e.pointerType==='touch'||innerWidth<741)return
  const r=$('map').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
  const {w,h,field,west,north}=mapGrid
  const at=clamp(Math.floor(y/r.height*h),0,h-1)*w+clamp(Math.floor(x/r.width*w),0,w-1)
  const q=field[at],v=q<0?null:L===0?(q-140)/2:L===5?depthCm(Math.expm1(q/27)):q
  const lon=wrap(west+x/r.width*view.span),lat=north-y/r.height*view.height
  const read=v==null?'—':'≈ '+(v>0&&v<.05&&L!==0?decimal('&lt;0.1'):one(v))+' '+units[L]
  positionMark($('probeMark'),v,tr('Map estimate'))
  $('probe').innerHTML='<b>'+read+'</b> &nbsp; '+formatCoords(lon,lat)
  const [c,W,H]=canvasSize($('mapCursor'),1.5)
  c.strokeStyle='#fff9';c.setLineDash([2,3]);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.moveTo(x,0);c.lineTo(x,H);c.stroke()
  c.setLineDash([]);c.strokeStyle='#000';c.lineWidth=3;c.beginPath();c.arc(x,y,7,0,turn);c.stroke();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke()
 })
}
let freezing=true
function isotherm(c,W,H){
 $('freeze').hidden=L!==0
 if(L!==0||!freezing||dragDay)return
 const {field,w,h}=mapGrid
 // Trace zero on the interpolated temperature field. Resolve saddles at the cell centre.
 const step=Math.max(2,round(w/W*2)),contour=new Path2D()
 for(let y=0;y<h-step;y+=step){
  for(let x=0;x<w-step;x+=step){
   const t=y*w+x,a=field[t]-140,b=field[t+step]-140,d=field[t+step*w]-140,e=field[t+step*(w+1)]-140
   const mask=(a>=0?1:0)|(b>=0?2:0)|(e>=0?4:0)|(d>=0?8:0)
   if(mask===0||mask===15)continue
   const pts=[],xx=x+.5,yy=y+.5
   if((a>=0)!==(b>=0))pts.push([xx+step*a/(a-b),yy])
   if((b>=0)!==(e>=0))pts.push([xx+step,yy+step*b/(b-e)])
   if((e>=0)!==(d>=0))pts.push([xx+step*d/(d-e),yy+step])
   if((d>=0)!==(a>=0))pts.push([xx,yy+step*a/(a-d)])
   if(pts.length===4&&(a+b+d+e>=0)!==(a>=0))pts.push(pts.shift())
   for(let j=0;j<pts.length;j+=2){
    contour.moveTo(pts[j][0]*W/w,pts[j][1]*H/h)
    contour.lineTo(pts[j+1][0]*W/w,pts[j+1][1]*H/h)
   }
  }
 }
 c.save();c.lineCap='round';c.lineWidth=3.1;c.strokeStyle='#15104ebb';c.stroke(contour);c.lineWidth=1.55;c.strokeStyle='#55f6ff';c.stroke(contour);c.restore()
}
function regional(){
 if(frame)cancelAnimationFrame(frame)
 frame=0
 const canvas=$('map'),W=canvas.clientWidth,H=canvas.clientHeight
 if(!W||!H||!view)return
 const ratio=clamp(devicePixelRatio,1.5,2)
 if(canvas.width!==round(W*ratio)||canvas.height!==round(H*ratio)){
  canvas.width=round(W*ratio);canvas.height=round(H*ratio)
 }
 const ctx=canvas.getContext('2d')
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
 const key=[mapKey(),L,night,mode].join('/')
 if(key!==layerKey){prepareLayer();layerKey=key}
 const area=mapArea
 const title=area===3?placeName(place):$('scope').querySelector('b').textContent
 canvas.setAttribute('aria-label',[title,$('scale').textContent,$('valid').textContent].join(' · '))
 const {span,lon}=view
 if(area===3||(area===4&&lastRatio!==W/H))view.height=mapHeight(span,view.lat)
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
 field(ctx,W,H,west,north);surface(ctx,W,H,west,north,dx,dy)
 ctx.strokeStyle='rgba(255,255,255,.77)'
 ctx.lineWidth=span<40?1.12:.85
 for(const shift of [-360,0,360]){
  if(shift+180<=west||shift-180>=west+span)continue
  const edges=new Path2D()
  edges.addPath(borders,new DOMMatrix([dx,0,0,-dy,(shift-west)*dx,north*dy]))
  ctx.strokeStyle='#080d29a6';ctx.lineWidth=1.95;ctx.stroke(edges);ctx.strokeStyle='#efffffdf';ctx.lineWidth=.92;ctx.stroke(edges)
 }
 drawCities(ctx,W,H,dx,dy)
}
function mapValue(city){
 if(city===place)return samples(D[i])[L]
 return nodeValue(city[6])
}
function nodeValue(node){
 const slot=mapSlot()
 if(L===5)return depthCm(snowWater(node,i*4+slot,true))
 if(currentFrame&&L===4)return snowWater(node,i*4+slot)
 if(L===4){
  let total=0
  for(let j=0;j<4;j++)total+=snowWater(node,i*4+j)
  return total
 }
 const start=(node*F.days.length*4+i*4)*16
 if(L!==1)return packed.getInt16(start+slot*16+2*[0,1,2,4][L],true)/100
 if(currentFrame)return packed.getInt16(start+slot*16+2,true)**2/1e6
 let rain=0
 for(let j=0;j<4;j++)rain+=packed.getInt16(start+j*16+2,true)**2/1e6
 return rain
}
