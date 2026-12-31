import {trailFX} from "../fx/trail.js?v=56"
import {winter} from './winter.js'
import {castle} from './castle.js'
import {alpine} from './alpine.js'
import {stages,schedule,limit,metres,advance,surface,resolve,cue,safeWidth} from './tour.js?v=54'
import {powderMaterial} from './powder.js'
import {trails} from './trails.js?v=52'
import {resetTricks,takeoff,trickStep,gatesAt} from './tricks.js'
import {course} from './rings.js'
import {controls} from '../play-controls.js?v=51'
import {compositor} from './post.js?v=54'
import {rider} from './riders.js'
import {snowSurface,flurries} from './lighting.js?v=53'
import * as T from '../animal-run/vendor/three.module.min.js'
import * as C from '../animal-run/camera.js?v=51'
import {spring,edge,plume,sheet} from './snow.js'
const $=id=>document.getElementById(id),sin=Math.sin,cos=Math.cos,abs=Math.abs,rand=Math.random,cl=x=>Math.min(1,Math.max(-1,x))
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false})
const scene=new T.Scene(),V=T.Vector3
scene.fog=new T.FogExp2(0xbac9e4,.0105)
const fill=new T.HemisphereLight(0xfff0ec,0x8eb3f6,1.38);scene.add(fill)
const sun=new T.DirectionalLight(0xffce9e,2.62);sun.position.set(18,27,-41);scene.add(sun)
const renderView=compositor(renderer)
const sprayFX=trailFX(renderer,true)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
sun.castShadow=true;sun.shadow.mapSize.set(1280,1280)
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:118})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00022;sun.shadow.normalBias=.043
scene.add(sun.target)
const rim=new T.DirectionalLight(0x97dfff,1.28);rim.position.set(-9,3,-4);scene.add(rim)
const loader=new T.TextureLoader()
scene.background=loader.load('peaks.png');scene.background.colorSpace=T.SRGBColorSpace
const snowfall=flurries(scene)
let level=0,timed=true,route=null,totals=[0,0]
const center=s=>9*sin(s*.012)+4*sin(s*.026)+(route?route.l*1.9*sin(s*.035):0)
const features=alpine(scene,ground,center)
const fortress=castle(scene,ground,center)
winter($('vista'))
function ground(x,s){let side=Math.max(0,abs(x-center(s))-13);return surface(s,route)+.45*sin(s*.1)+.28*sin(x*.38+s*.14)+Math.min(9,side*side*.01)*(1+.38*sin(s*.08+x*.15))}
const terrain=new T.PlaneGeometry(1,1,84,110),pos=terrain.attributes.position
const snow=new T.Mesh(terrain,snowSurface()),ids=terrain.index.array
for(let i=0;i<ids.length;i+=3){let a=ids[i];ids[i]=ids[i+1];ids[i+1]=a}
snow.receiveShadow=true;snow.frustumCulled=false;scene.add(snow)
const dummy=new T.Object3D()
function batch(g,c,n){const o=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:c,flatShading:false}),n);o.frustumCulled=false;scene.add(o);return o}
const texture=loader.load('trees.png')
texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
const forest=[[.001,.351],[.359,.642],[.651,.999]].map(([a,b])=>{
 const g=new T.PlaneGeometry(1,1),uv=g.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setX(j,a+(b-a)*uv.getX(j))
 const trees=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:texture,alphaTest:.39,side:T.DoubleSide}),200)
 trees.castShadow=true;trees.frustumCulled=false;scene.add(trees);return trees
})
function set(o,i,x,y,z,w,h,d,angle=0){dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}
let lastRow
function mountain(s){
 const row=Math.floor(s/2)
 if(row===lastRow)return
 lastRow=row
 for(let i=0;i<pos.count;i++){let x=(i%85-42)*1.6,z=(row+Math.floor(i/85)-9)*2;pos.setXYZ(i,x,ground(x,z),-z)}
 pos.needsUpdate=true;terrain.computeVertexNormals()
 const count=[0,0,0]
 for(let j=row-8;j<row+67;j++)for(let l=0;l<3;l++){
 const z=j*2+sin(j*7+l),x=center(z)+(j+l&1?1:-1)*(15+l*7+4*(1+sin(j*57+l*4))),h=8.7+4.1*cos(j*37+l),y=ground(x,z),v=Math.abs(j*17+l*23)%3
 if(l===0&&route?.tunnels.some(([a,b])=>z>a-4&&z<b+4))continue
 const w=h*(v===1?.52:.68)
 set(forest[v],count[v]++,x,y+h*.45,-z,w,h,1,.14*sin(j))
 if(l===0)set(forest[v],count[v]++,x,y+h*.45,-z,w*.9,h,1,1.52)
 }
 forest.forEach((o,i)=>{o.count=count[i];o.instanceMatrix.needsUpdate=true})
}
const players=[rider(scene,0),rider(scene,1)]
const tracks=trails(scene,ground)
let weather=0,preference=0,direct=false,gust=0
const weatherButtons=Array.from($('weather').children)
function setWeather(i){
 weather=i
 weatherButtons.forEach((o,j)=>o.setAttribute('aria-pressed',String(j===i)))
 sun.color.set([0xffce9e,0xffd19a,0xb3d7ff][i]);fill.color.set([0xfff0ec,0xa3c4f5,0xadc9ef][i])
 scene.fog.color.set([0xbac9e4,0x46678e,0x758ca7][i])
 snow.material.userData.wet.value=i===2?1:0
}
weatherButtons.forEach((b,i)=>b.onclick=()=>{preference=i;setWeather(i)})
let N=3200,idx=0
const dust=new T.BufferGeometry(),xyz=new Float32Array(N*3),size=new Float32Array(N),alpha=new Float32Array(N)
for(const [name,a,n] of [['position',xyz,3],['radius',size,1],['opacity',alpha,1]])dust.setAttribute(name,new T.BufferAttribute(a,n))
const mist=new T.Points(dust,powderMaterial());mist.renderOrder=2;mist.frustumCulled=false;scene.add(mist)
const grains=Array.from({length:N},()=>({life:0}))
function spray(p,t,dt,land){
 const a=abs(p.turn),flow=plume(p,a*1.6,a*.29)
 const wet=weather===2,burst=Math.min(1.2,abs(p.turnV||0)*.19),force=Math.min(1,land?1:a+.33*burst)
 const pace=Math.min(1.35,.8+dist*.002)
 p.acc+=dt*(150+1150*a+230*burst)*flow.pwN*pace*(wet?.72:weather===1?2.7:1.85)+(land?150:0)
 while(p.acc>=1){
 p.acc--
 const side=land||a<.08||rand()>.88?(rand()>.5?1:-1):-Math.sign(p.turn||rand()-.5),al=rand()*flow.alMax
 const g=grains[idx],fine=rand()<(wet?.89:.76)
 const wave=.58+sheet(al,t)*.83
 const v=wave*flow.reach*(land?4.5:1.1+1.75*a+burst)*Math.sqrt(pace)
 const ang=flow.elBase*(.58+.59*rand())+.19*force
 const behind=al+rand()*.31
 const width=wet?.27:(.38+.52*force)*(.66+.52*rand())*flow.pwR
 Object.assign(g,{x:p.x+(.17+.12*rand())*side-behind*sin(p.yaw),y:p.base+.095,s:dist-behind,
 vx:side*v*cos(ang)*(fine?1:.83),vy:Math.min(5.8,v*sin(ang)+rand()*(.7+force))*(fine?1:.71),
 r:fine?.018+.043*rand():width,life:1,fade:fine?1.38:wet?1.75:.88,
 op:fine?.95:wet?.15:.21+.24*force})
 idx=(idx+1)%N
 }
}
function updateSnow(dt){
 grains.forEach((g,i)=>{
 if(g.life<=0)return
 g.life=Math.max(0,g.life-dt*g.fade);g.vy-=dt*(g.r<.1?9.8:4.3);g.vx+=dt*((g.r>.1?gust*2.9:.25)-g.vx*.74);g.x+=dt*g.vx;g.y=Math.max(ground(g.x,g.s)+.04,g.y+dt*g.vy)
 xyz.set([g.x,g.y,-g.s],i*3);size[i]=g.r*(g.r<.1?1:1+1.65*(1-g.life));alpha[i]=g.life*(.34+.66*g.life)*g.op
 })
 for(const a of Object.values(dust.attributes))a.needsUpdate=true

}
const drawCourse=course(scene,ground)
let gates=[],clock=0
let n=2,state='menu',motion=false,dist=0,keys={},fingers=new Map(),ready=0,missing=0
function reset(){
 sprayFX.reset()
 lastRow=undefined
 clock=0;dist=0;tracks.reset();alpha.fill(0);grains.forEach(g=>g.life=0)
 for(let p of players){
 Object.assign(p,{x:n===1?0:p.i?2:-2,turn:0,turnV:0,yaw:0,yawV:0,lift:0,vy:0,acc:0,bite:10,beta:0,powder:.8,input:0,drag:null,camX:n===1?0:p.i?2:-2,camXV:0})
 resetTricks(p);p.bumps=0;p.safeAt=0
 p.root.visible=p.shade.visible=p.i<n
 }
}
function jump(i){
 const p=players[i];if(state!=='run'||!p)return
 if(p.duration){if(p.airTime/p.duration<.23)p.flip=true;return}
 if(gates.some(g=>g.ramp&&Math.abs(g.x-p.x)<2.2&&g.s-dist>=8&&g.s-dist<16)){
  p.prime=clock+1
 }else takeoff(p,6.4,p.tuck>.1)
}
function move(p,t,dt,speed){
 const i=p.i,axis=i?(+!!keys.ArrowRight-!!keys.ArrowLeft):(+!!keys.KeyD-!!keys.KeyA)
 const u=p.drag??(axis||(!i&&n===1&&(+!!keys.ArrowRight-!!keys.ArrowLeft))||p.input)
 let offset=p.x-center(dist),guide=cl((center(dist+13)+(n===2?(i?2:-2):0)-p.x)/13)
 p.powder=weather===2?.12:weather===1?.92+.08*sin(dist*.3):.48+.45*Math.min(1,abs(offset)/9)
 spring(p,'turn',cl(u+guide*.29),10,dt)
 p.beta=(p.turn-p.yaw)*.18
 let force=edge(p,.85*p.turn,speed)

 spring(p,'yaw',cl(force*.045+guide*.24-cl(offset/14)*Math.max(0,abs(offset)-9)*.21),7,dt)
 p.x+=speed*sin(p.yaw)*dt
 p.tuck=Math.max(0,p.tuck-dt)
 if(keys[i?'ArrowDown':'KeyS']||n===1&&keys.ArrowDown)p.tuck=.55
 if(route){
  const lip=route.drops.find(z=>dist-speed*dt<z&&dist>=z)
  if(lip&&!p.duration)takeoff(p,5.1,p.tuck>.1)
  if(clock>96){
   const edge=safeWidth(clock,level)
   if(abs(offset)>edge-1)p.yaw-=Math.sign(offset)*dt*1.8
  }
 }
 const {angle,land}=trickStep(p,gates,dist,speed*dt,dt,clock)
 if(route)resolve(p,route,dist,dist-speed*dt,clock,center)
 p.base=ground(p.x,dist)
 p.root.position.set(p.x,p.base+p.lift+.05,-dist)
 p.root.rotation.y=-p.yaw;p.animate(p,t)
 p.shade.position.set(p.x+.18,p.base+.065,-dist);p.shade.rotation.x=-Math.PI/2-Math.atan((ground(p.x,dist+.3)-ground(p.x,dist-.3))/.6)
 p.root.rotation.order='YXZ'
 p.root.rotation.x=Math.atan((ground(p.x+.4*sin(p.yaw),dist+.4*cos(p.yaw))-ground(p.x-.4*sin(p.yaw),dist-.4*cos(p.yaw)))/.8)+p.lift*.12
 if(angle){
  // Rotate around the tucked skier's centre of mass.
  p.root.rotation.x+=angle
  p.root.position.y+=.72*(1-cos(angle))
  p.root.position.z-=.72*sin(angle)*cos(p.yaw)
  p.root.position.x+=.72*sin(angle)*sin(p.yaw)
 }
 tracks.step(p,dist,weather===2)
 if(p.lift)return
 if(land)sprayFX.emit(p.x,p.base+.13,-dist,weather===2?.62:1.18)
 spray(p,t,dt,land)
}
const control=controls($('controlRow'),$('instructions'),value=>select(value==='face'?1:n))
function select(num){if(num>1&&control.mode==='face')control.choose('standing',false);n=num;$('solo').setAttribute('aria-pressed',n===1);$('duo').setAttribute('aria-pressed',n===2);$('help').textContent=n===2?'Two players · Turn your phone sideways.':'Solo · Full screen';reset()}
$('solo').onclick=()=>select(1);$('duo').onclick=()=>select(2)
function clear(){keys={};fingers.clear();for(let p of players){p.input=0;p.drag=null}}
function show(s){
 state=s;clear()
 $('vista').hidden=s==='run'||s==='paused'
 $('view').hidden=!$('vista').hidden
 const play=s==='run'||s==='paused'
 $('finish').hidden=s!=='finish'
 $('status').hidden=!play||!route
 $('jumpPads').hidden=s!=='run'||motion&&control.mode==='standing'
 $('jumpPads').replaceChildren()
 for(let i=0;i<n;i++){
  const b=document.createElement('button')
  b.textContent=(n>1?'P'+(i+1)+' · ':'')+'Jump'
  b.onpointerdown=e=>{e.preventDefault();jump(i)}
  b.onclick=e=>{if(!e.detail)jump(i)}
  $('jumpPads').append(b)
 }
 $('menu').hidden=s!=='menu';$('setup').hidden=s!=='setup'
 $('hud').hidden=$('pause').hidden=$('back').hidden=!play
 $('hud').lastElementChild.hidden=n===1;$('pause').textContent=s==='paused'?'Resume':'Pause'
 $('hint').hidden=s!=='paused';$('hint').textContent='Paused'
}
function menu(){C.close();motion=false;route=null;setWeather(direct?1:preference);reset();show('menu')}
$('home').onclick=menu
function chooseRun(value,castleOnly=false){
 direct=castleOnly
 $('castleRun').setAttribute('aria-pressed',direct)
 $('weather').hidden=direct
 setWeather(direct?1:preference)
 timed=value;$('tour').setAttribute('aria-pressed',value&&!direct);$('free').setAttribute('aria-pressed',!value)
 $('start').textContent=direct?'Ski the castle':value?'Start tour':'Free ski'
}
$('tour').onclick=()=>chooseRun(true)
$('castleRun').onclick=()=>chooseRun(true,true)
$('free').onclick=()=>chooseRun(false)
function beginStage(){
 route=timed?schedule(level):null
 setWeather(route?.l===1?1:preference)
 reset();missing=0;show('run');last=performance.now()
}
function complete(){
 const active=players.slice(0,n)
 active.forEach(p=>totals[p.i]+=p.points)
 $('stageTitle').textContent=level===2?'Tour complete':stages[level]+' complete'
 $('scores').textContent=active.map(p=>'P'+(p.i+1)+'   '+p.points+' pts · '+p.ringCount+' rings · '+p.bumps+' hits · '+totals[p.i]+' total').join('\n')
 $('next').textContent=level===2?'New tour':'Next · '+stages[level+1]
 show('finish')
}
$('next').onclick=()=>{
 if(state!=='finish')return
 if(level===2){totals=[0,0];level=0;chooseRun(true)}else level++
 beginStage()
}
$('retry').onclick=()=>{
 if(state!=='finish')return
 players.slice(0,n).forEach(p=>totals[p.i]-=p.points)
 beginStage()
}
$('cancel').onclick=$('back').onclick=menu
function start(camera){motion=camera;if(!camera)C.close();level=direct?1:0;totals=[0,0];beginStage()}
$('fallback').onclick=()=>start(false)
$('start').onclick=async()=>{
 if(control.mode==='touch')return start(false)
 show('setup');ready=0;$('guide').textContent='Allow the front camera…'
 try{await C.open(n,()=>$('guide').textContent='Loading motion controls…',control.mode)}
 catch(e){if(state==='setup'){C.close();$('guide').textContent='Camera unavailable. Try touch or go back to retry.'}}
}
function pause(){last=performance.now();if(state==='run'||state==='paused')show(state==='run'?'paused':'run')}
$('pause').onclick=pause
function read(t){
 const r=C.read(t,control.mode!=='couch',true);if(!r)return
 const ok=r.registered&&r.people.every(p=>p.present)
 if(state==='setup'){
 ready=ok?(ready||t):0
 $('guide').textContent=ok?'Starting in '+Math.ceil((ready+2000-t)/1000):r.detected+' / '+n+' in view · '+(control.mode==='face'?'Look straight at the camera':control.mode==='couch'?'Sit upright with shoulders visible':n===2?'Stand side by side':'Stand in the center')
 if(ok&&t-ready>=2000)start(true)
 return
 }
 if(state!=='run')return
 missing=ok?0:missing||t
 $('hint').hidden=ok||t-missing<600
 $('hint').textContent='Step back into view or use touch'
 players.forEach(p=>p.input=0)
 for(let [i,k] of r.actions){if(k==='pause'){pause();return}if(k==='duck')players[i].tuck=.65;if(k==='left'||k==='right')players[i].input=k==='left'?-1:1}
 r.jumps.forEach(jump)
}
onkeydown=e=>{keys[e.code]=true;if(e.repeat)return
 if(['Space','KeyW'].includes(e.code)){e.preventDefault();jump(0)}
 if(e.code==='ArrowUp')jump(n-1)
 if(e.code==='Escape')pause()}
onkeyup=e=>keys[e.code]=false
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run')pause()})
onblur=()=>{clear();if(state==='run')pause()}
onpagehide=()=>C.close()
const c=$('view')
c.onpointerdown=e=>{
 if(state!=='run')return
 const i=n===2&&e.clientX>=innerWidth/2?1:0
 if(players[i].drag!==null)return
 c.setPointerCapture(e.pointerId);players[i].drag=0;fingers.set(e.pointerId,{i,x:e.clientX,y:e.clientY,t:e.timeStamp})
}
c.onpointermove=e=>{const f=fingers.get(e.pointerId);if(f)players[f.i].drag=cl((e.clientX-f.x)/Math.min(85,innerWidth/n*.21))}
c.onpointerup=c.onpointercancel=e=>{const f=fingers.get(e.pointerId);if(!f)return
 if(e.type==='pointerup'&&e.clientY-f.y>32)players[f.i].tuck=1.45
 else if(e.type==='pointerup'&&(f.y-e.clientY>40||e.timeStamp-f.t<240&&abs(e.clientX-f.x)<12))jump(f.i)
 players[f.i].drag=null;fingers.delete(e.pointerId)}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,2.5,Math.sqrt(3100000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false);mist.material.uniforms.scale.value=innerHeight*renderer.getPixelRatio()}
onresize=resize;resize();reset()
let last=performance.now(),budget=1,slow=0
function frame(t){
 const delta=(t-last)/1000,dt=Math.max(0,Math.min(.05,delta));last=t
 if(state==='run'){
 slow=Math.max(-70,Math.min(20,slow+(delta>.037?1:-1)))
 if(slow>=20){budget=Math.max(.68,budget-.1);slow=0}
 if(slow<=-70){budget=Math.min(1,budget+.05);slow=0}
 }
 if(state==='setup'||motion&&state==='run')try{read(t)}catch{C.close();motion=false;if(state==='setup')$('guide').textContent='Tracking unavailable. Use touch.';else{pause();$('hint').textContent='Camera lost · Resume with touch'}}
 const demo=state==='menu'||state==='setup'
 if(demo||state==='paused'||state==='finish'){requestAnimationFrame(frame);return}
 if(state!=='paused'){
 const elapsed=route?advance(clock,delta,true)-clock:dt
 const steps=Math.max(1,Math.ceil(elapsed/.05))
 for(let step=0;step<steps;step++){
 const tick=elapsed/steps
 const speed=route?(metres(clock+tick,level)-metres(clock,level))/(tick||1):demo?7:Math.min(17,10+dist*.03)
 dist+=tick*speed;clock+=tick
 gust=sin(clock*.76)+.46*sin(clock*1.89)
 const strength=.5+.5*sin(clock*.41)
 scene.fog.density=[.0105,.0068+strength*.002,.014+strength*.006][weather]
 sun.intensity=[2.62,2.1-.24*strength,1.12][weather]
 fill.intensity=[1.38,1.06,1.06][weather]
 gates=demo?[]:gatesAt(dist,n,center)
 if(route)gates=gates.filter(g=>g.s<route.end-10&&!route.drops.some(z=>Math.abs(z-g.s)<21))
 for(let p of players.slice(0,n)){
 if(demo)p.input=.72*sin(t*.0013+p.i*.8)
 move(p,clock,tick,speed);spring(p,"camX",p.x,15,tick)
 }
 updateSnow(tick)
 }
 drawCourse(gates,dist);mountain(dist);fortress(route,dist)
 const inside=features(route,dist,clock,innerHeight*renderer.getPixelRatio()*budget)
 snowfall.points.visible=!inside
 if(inside){sun.intensity=.52;fill.intensity=1.18}
 if(route){
  const sec=Math.ceil(Math.max(0,limit-clock))
  $('timer').textContent='L'+(level+1)+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
  $('cue').textContent=cue(route,clock)
  $('progress').style.width=clock/limit*100+'%'
  if(clock>=limit-1e-6){complete();requestAnimationFrame(frame);return}
 }
 }
 sprayFX.step(delta)
 const views=demo?1:n,w=innerWidth/views
 const span=Math.min(1,w/innerHeight*818/1922)
 scene.background.repeat.x=span;scene.background.offset.x=(1-span)*.59
 sun.target.position.set(center(dist),0,-dist-7)
 sun.position.copy(sun.target.position).add(new V(18,27,-41))
 renderer.shadowMap.needsUpdate=state!=="paused"
 snowfall(clock,innerHeight*renderer.getPixelRatio()*budget,weather,gust);renderer.setScissorTest(true)
 for(let i=0;i<views;i++){
 const p=players[i],cam=p.cam
 cam.aspect=w/innerHeight;cam.updateProjectionMatrix()
 const x=p.camX,d=demo?6:Math.max(6.1,3.9/cam.aspect)
 cam.position.set(x,ground(x,dist-d)+2.65+d*.09,-dist+d)
 cam.lookAt(x+p.yaw*2,p.base+.44+.62*p.lift,-dist-4)
 renderView(scene,cam,i,w,innerHeight,budget,weather,clock)
 sprayFX.draw(cam)
 if(!demo){
  const b=$('hud').children[i]
  b.textContent='P'+(i+1)+' · '+p.points+' pts'
  b.dataset.info=p.until>clock?p.bonus:p.prime>clock?'Flip ready':p.tuck?'Tuck':p.ringCount+' rings · '+Math.floor(dist)+' m'
 }
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
