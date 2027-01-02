const plane=720*361, turn=Math.PI*2
let origin=[8,31], globeRadius,globeCenter,dragging=null,drawJob,loop=0,prevTime
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function orient(city){
 origin=[wrap(city[1]-10),clamp(city[2]-Math.sign(city[2])*16,-73,73)]
}
function draw(){
 if(!D||!mapView())return
 if(mode!=='report')updateJets()
 if(mode!=='report'&&!activeMap()){
  cancelAnimationFrame(loop)
  resumeWind=null
  frame=0
  mapStatus(hu?'Térkép betöltése…':'Loading map…')
  if(!dragDay){
   if(currentFrame)requestFrame(currentFrame.step)
   else if(!following||dailyFallback)requestDay(i)
  }
  return
 }
 mapStatus()
 if(mode==='region'){cancelAnimationFrame(loop);regional();return}
 if(mode!=='orb'){cancelAnimationFrame(loop);return}
 const key=[mapKey(),L,night,mode].join('/')
 if(key!==layerKey){prepareLayer();layerKey=key}
 globe(dragDay)
}
function setupGlobe(){
 const canvas=$('earth')
 $('flow').onclick=()=>{cloudFlow=jetsOn||!cloudFlow;setJets(false)}
 $('closer').onclick=()=>{focusPlace();switchView('region')}
 $('focus').onclick=()=>{origin=[place[1],place[2]];draw()}
 new ResizeObserver(()=>{
  if(D&&mode==='orb'&&(canvas.clientWidth!==globeWidth||canvas.clientHeight!==globeHeight))draw()
 }).observe(canvas)
 new IntersectionObserver(([entry])=>{
  globeVisible=entry.isIntersecting
  if(!globeVisible)cancelAnimationFrame(loop)
  else if(mode==='orb'&&(jetsOn||cloudFlow)&&!reduced.matches&&resumeWind)resumeWind()
 }).observe(canvas)
 function pos(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left-globeCenter[0])/globeRadius,(e.clientY-r.top-globeCenter[1])/globeRadius]
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||!globeCenter)return
  const [x,y]=pos(e)
  if(x*x+y*y>1)return
  stop();canvas.setPointerCapture(e.pointerId)
  dragging={x,y,old:origin,moved:false}
 }
 canvas.onpointermove=e=>{
  if(!dragging)return
  const [x,y]=pos(e),d=dragging
  if(!d.moved&&Math.hypot(x-d.x,y-d.y)*globeRadius<4)return
  d.moved=true
  origin=[wrap(d.old[0]-(x-d.x)*67),clamp(d.old[1]+(y-d.y)*67,-89,89)]
  if(!drawJob)drawJob=requestAnimationFrame(()=>{drawJob=0;globe(true)})
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!dragging)return
  const d=dragging;dragging=null
  cancelAnimationFrame(drawJob);drawJob=0
  if(d.moved||e.type!=='pointerup'){draw();return}
  const [x,y]=pos(e)
  if(x*x+y*y>1)return
  const s=Math.sin(origin[1]*rad),c=Math.cos(origin[1]*rad),z=Math.sqrt(1-x*x-y*y)
  const lon=wrap(origin[0]+Math.atan2(x,c*z+s*y)/rad),lat=Math.asin(s*z-c*y)/rad
  const [index,km]=nearest(F.catalog,lon,lat,1)
  if(km<125)selectPlace(F.catalog[index])
  else if(inside(lon,lat))selectPlace(coordinate(lon,lat))
  else{openPicker();offerCity(lon,lat)}
 }
 canvas.onkeydown=e=>{
  const delta={ArrowDown:[0,-10],ArrowUp:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key]
  if(delta){e.preventDefault();origin=[wrap(origin[0]+delta[0]),clamp(origin[1]+delta[1],-89,89)];draw()}
  if(e.key==='Home'){$('focus').click();e.preventDefault()}
  if(e.key==='+'||e.key==='=')$('closer').click()
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='orb')draw()})
 reduced.addEventListener('change',draw)
}
function lerpWind(base,x,y){
 const field=activeMap().wind
 const a=x|0,b=Math.min(359,y|0),j=base+720*b+a,k=a===719?j-719:j+1,t=x-a,f=y-b
 return (field[j]*(1-t)+field[k]*t)*(1-f)+(field[j+720]*(1-t)+field[k+720]*t)*f
}
let projectionCache,coastCache,windCache,globeWidth,globeHeight,resumeWind,globeVisible=true
function globe(fast=false){
 cancelAnimationFrame(loop)
 resumeWind=null
 const target=$('earth'),w=target.clientWidth,h=target.clientHeight
 if(!w||!h||!activeMap()||!rasters)return
 globeWidth=w;globeHeight=h
 const position=[w,h,...origin].join('/')
 const ratio=fast ? .68 : clamp(1250/Math.min(w,h),1,2)
 const [ctx]=canvasSize(target,ratio),[c]=canvasSize($('geo'),2)
 const [motion]=canvasSize($('current'),1.5)
 const cx=w/2,cy=h/2,R=Math.floor(Math.min(w/2-(w<460?9:40),h/2-9))
 globeCenter=[cx,cy];globeRadius=R
 const s=Math.sin(origin[1]*rad),q=Math.cos(origin[1]*rad)
 const n=Math.floor(R*ratio)*2
 if(n<4)return
 const texture=document.createElement('canvas');texture.width=texture.height=n
 const tc=texture.getContext('2d'),im=tc.createImageData(n,n),pix=im.data
 // Inverse orthographic projection is independent of layer and date.
 // Keep one full-resolution view. Pointer drags bypass the cache.
 const reuse=!fast&&projectionCache?.n===n&&projectionCache.lon===origin[0]&&projectionCache.lat===origin[1]
 const coords=fast?null:projectionCache?.n===n?projectionCache.coords:new Float32Array(2*n*n)
 if(!fast)projectionCache={n,lon:origin[0],lat:origin[1],coords}
 let seed=593291
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let row=0;row<n;row++){
  const y=1-(row+.5)*2/n,yy=1-y*y
  const left=Math.max(0,Math.floor((1-Math.sqrt(yy))*n*.5))
  for(let col=left;col<n-left;col++){
   const k=(row*n+col)*4
   let lon,lat
   if(reuse){
    lon=coords[k/2];lat=coords[k/2+1]
    if(lat>90)continue
   }else{
    const x=(col+.5)*2/n-1,r2=yy-x*x
    if(r2<0){
     if(coords)coords[k/2+1]=91
     continue
    }
    const z=Math.sqrt(r2)
    lon=wrap(origin[0]+Math.atan2(x,q*z-s*y)/rad)
    lat=Math.asin(s*z+q*y)/rad
    if(coords){coords[k/2]=lon;coords[k/2+1]=lat}
   }
   const b=mapColor(sampleMap(lon,lat))
   pix[k]=b[0];pix[k+1]=b[1];pix[k+2]=b[2]
   pix[k+3]=255
  }
 }
 tc.putImageData(im,0,0)
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,turn);ctx.clip()
 ctx.drawImage(texture,cx-R,cy-R,2*R,2*R)
 const project=(lon,lat)=>{
  const dl=(lon-origin[0])*rad,cp=Math.cos(lat*rad),sp=Math.sin(lat*rad),cz=cp*Math.cos(dl)
  return [cx+R*cp*Math.sin(dl),cy-R*(q*sp-s*cz),s*sp+q*cz]
 }
 // The coastline and graticule only move when the camera moves.
 if(coastCache?.position!==position){
  const grid=new Path2D(),land=new Path2D()
  function linework(path,points){
   let visible=false
   for(const ll of points){
    const [x,y,z]=project(ll[0],ll[1])
    if(z>=0)path[visible?'lineTo':'moveTo'](x,y)
    visible=z>=0
   }
  }
  for(let lon=-180;lon<180;lon+=15)linework(grid,Array.from({length:181},(_,j)=>[lon,j-90]))
  for(let lat=-75;lat<=75;lat+=15)linework(grid,Array.from({length:361},(_,j)=>[j-180,lat]))
  for(const a of lines)linework(land,a)
  coastCache={position,grid,land}
 }
 ctx.strokeStyle='#e7f2ff3f';ctx.lineWidth=.48;ctx.stroke(coastCache.grid)
 ctx.strokeStyle='rgba(6,12,45,.38)';ctx.lineWidth=1.48;ctx.stroke(coastCache.land)
 ctx.strokeStyle='rgba(247,254,255,.92)';ctx.lineWidth=R<196?.55:.88;ctx.stroke(coastCache.land)
 ctx.restore()
 c.beginPath();c.arc(cx,cy,R,0,turn);c.strokeStyle=night?'#a1caffb0':'#415374';c.lineWidth=.78;c.stroke()
 // At the limb z=0. Its geographic latitude is asin(cos(centerLat)*y).
 if(w>=460&&R>=180){
  c.font='500 10px Plex, monospace';c.textBaseline='middle'
  c.fillStyle=night?'#bdc2cd':'#3e4451'
  for(let k=-80;k<=80;k+=10){
   const Y=Math.sin(k*rad)/q
   if(Math.abs(Y)>.94)continue
   for(const sign of [-1,1]){
    const X=Math.sqrt(1-Y*Y)*sign
    c.beginPath();c.moveTo(cx+X*(R+3),cy-Y*(R+3));c.lineTo(cx+X*(R+9),cy-Y*(R+9));c.stroke()
    c.textAlign=sign>0?'left':'right'
    c.fillText(Math.abs(k)+'°'+(k>0?tr('N'):k<0?tr('S'):''),cx+X*(R+13),cy-Y*(R+13))
   }
  }
 }
 const [px,py,z]=project(place[1],place[2])
 if(z>0){
  const tag=placeName(place).toUpperCase()
  c.font='500 '+(R<190?10:12)+'px Plex, monospace';c.textAlign='left';c.textBaseline='middle'
  const tw=Math.min(w*.6,c.measureText(tag).width+14),tx=clamp(px+11,1,w-tw-1),ty=clamp(py-29,1,h-25)
  c.fillStyle='#070809';c.fillRect(tx,ty,tw,23)
  c.fillStyle='white';c.fillText(tag,tx+7,ty+12,tw-14)
  c.strokeStyle='#ffffffbc';c.lineWidth=1.15;c.beginPath();c.arc(px,py,10,0,turn);c.stroke()
  c.strokeStyle='#121418';c.lineWidth=2;c.fillStyle='#e1ff29';c.beginPath();c.arc(px,py,6.6,0,turn);c.fill();c.stroke()
 }
 target.setAttribute('aria-label',placeName(place)+' · '+$('scale').textContent+' · '+$('valid').textContent+(hu?'. Húzással vagy a nyílbillentyűkkel forgathatod. A Home középre igazít, a + megnyitja a térképet.':'. Drag or use arrows to rotate. Home centers. Plus opens regional map.'))
 const jet=jetField()
 if(fast||(jetsOn?!jet:!cloudFlow))return
 // All six layers share one wind field per valid time and camera.
 const key=position+'/'+mapKey()+(jet?'/jet':'/surface')
 if(windCache?.key!==key){
  // Express east and north velocities in the screen tangent basis at each seed.
  const grid=2.3
  const windW=Math.ceil(w/grid)+2,windH=Math.ceil(h/grid)+2
  const windGrid=new Float32Array(windW*windH*2)
  for(let v=0;v<windH;v++)for(let u=0;u<windW;u++){
   const X=(u*grid-cx)/R,Y=(cy-v*grid)/R
   if(X*X+Y*Y>.9998)continue
   const Z=Math.sqrt(1-X*X-Y*Y),dl=Math.atan2(X,q*Z-s*Y),phi=Math.asin(s*Z+q*Y),lon=(origin[0]+dl/rad+360)%360,lat=90-phi/rad
   const [east,north]=jet?jetVector(jet,lon,90-lat):
    [(lerpWind(plane,lon*2,lat*2)-128)/2,(lerpWind(plane*2,lon*2,lat*2)-128)/2]
   const j=2*(v*windW+u)
   windGrid[j]=east*Math.cos(dl)-north*Math.sin(phi)*Math.sin(dl)
   windGrid[j+1]=-east*s*Math.sin(dl)-north*(q*Math.cos(phi)+s*Math.sin(phi)*Math.cos(dl))
  }
  const particles=[]
  const batches=24,paths=Array.from({length:batches},()=>new Path2D())
  const tips=new Path2D()
  const seeds=jet?Math.max(480,R*R*.016):Math.max(1450,R*R*.063)
  for(let j=0;j<seeds;j++){
   const theta=random()*turn,r=R*Math.sqrt(random())*.995
   let x=cx+Math.cos(theta)*r,y=cy+Math.sin(theta)*r
   const a=[x,y],offset=Math.floor(random()*batches)
   for(let k=0;k<32;k++){
    const ix=x/grid,iy=y/grid,m=(ix|0)+(iy|0)*windW,t=ix%1,f=iy%1
    const j=2*m,z=j+windW*2,g=windGrid
    const vx=(g[j]*(1-t)+g[j+2]*t)*(1-f)+(g[z]*(1-t)+g[z+2]*t)*f
    const vy=(g[j+1]*(1-t)+g[j+3]*t)*(1-f)+(g[z+1]*(1-t)+g[z+3]*t)*f
    const speed=Math.hypot(vx,vy)
    if(speed<(jet?4:.26))break
    const stride=(R/270)*.54/Math.sqrt(speed),xx=x+vx*stride,yy=y+vy*stride
    if((xx-cx)**2+(yy-cy)**2>=R*R)break
    paths[(offset+k)%batches].moveTo(x,y);paths[(offset+k)%batches].lineTo(xx,yy)
    if(jet&&k===14&&j%6===0){
     const u=vx/speed,v=vy/speed
     tips.moveTo(xx-4*u-2.5*v,yy-4*v+2.5*u)
     tips.lineTo(xx,yy)
     tips.lineTo(xx-4*u+2.5*v,yy-4*v-2.5*u)
    }
    x=xx;y=yy;a.push(x,y)
   }
   if(a.length>=10&&j%3===0)particles.push([a,random()*100])
  }
  windCache={key,paths,particles,batches,tips}
 }
 const {paths,particles,batches,tips}=windCache
 ctx.save();ctx.lineWidth=R<200?.46:.57;ctx.lineCap='round'
 if(jet){
  ctx.strokeStyle='rgba(4,17,50,.28)'
  ctx.lineWidth=2.4
  for(const path of paths)ctx.stroke(path)
  ctx.stroke(tips)
  ctx.lineWidth=1.1
 }
 paths.forEach((path,j)=>{ctx.strokeStyle=jet?'rgba(110,255,255,'+(.22+.46*j/batches)+')':'rgba(245,254,255,'+(.055+.19*j/batches)+')';ctx.stroke(path)})
 if(jet){ctx.strokeStyle='#e0ffff';ctx.stroke(tips)}
 ctx.restore()
 prevTime=0
 if(reduced.matches)return
 function drift(time){
  if(!globeVisible||document.hidden||mode!=='orb'||(!jetsOn&&!cloudFlow))return
  loop=requestAnimationFrame(drift)
  if(time-prevTime<40)return
  prevTime=time;motion.clearRect(0,0,w,h);motion.lineWidth=jet?1.75:R<200?.6:.8;motion.lineCap='round'
  for(let b=0;b<3;b++){
   motion.beginPath()
   for(const [a,offset] of particles){
    const j=(((time*.014+offset)%49)|0)-3*b
    if(j<3||j*2>=a.length)continue
    motion.moveTo(a[2*j-6],a[2*j-5]);motion.lineTo(a[2*j],a[2*j+1])
   }
   motion.strokeStyle='rgba(255,255,255,'+(.53-.16*b)+')';motion.stroke()
  }
 }
 resumeWind=()=>{
  cancelAnimationFrame(loop)
  if(globeVisible)loop=requestAnimationFrame(drift)
 }
 resumeWind()
}
