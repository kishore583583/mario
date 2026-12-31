import {nightSky} from './sky.js?v=64'
import {follow} from './follow.js?v=64'
import {village} from './village.js?v=64'
import * as T from '../animal-run/vendor/three.module.min.js'
import {path,height,enemyX,width} from './play.js?v=64'
import {surgeFX} from '../fx/surge.js'
const {sin,cos,PI}=Math
const tau=PI*2
export function engine(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const fx=surgeFX(renderer),cam=new T.PerspectiveCamera(58,1,.08,125)
 const scene=new T.Scene()
 const sky=nightSky(scene)
 scene.fog=new T.FogExp2(0x52478d,.0185)
 const sun=new T.DirectionalLight(0xffdeae,2.05);sun.position.set(-6,8,3)
 const rim=new T.DirectionalLight(0x6cbbff,3.25);rim.position.set(3,3,-6)
 const flash=new T.PointLight(0xff9f34,0,10)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.035
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.5,far:63})
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(sun.target,sun,rim,new T.HemisphereLight(0xc2dbff,0xa6578a,1.43),flash)
 scene.children.forEach(m=>{if(m.isLight)m.layers.enable(1)})
 const obj=new T.Object3D(),color=new T.Color(),materials=new T.MeshStandardMaterial({roughness:.76})
 const lit=new T.MeshBasicMaterial({toneMapped:false})
 const pools=[]
 function batch(geom,count,mat=materials){
  const mesh=new T.InstancedMesh(geom,mat,count);mesh.frustumCulled=false;mesh.castShadow=mat!==lit&&geom.type!=="PlaneGeometry";mesh.receiveShadow=mat!==lit;if(mat===lit||mat.map&&!mat.transparent||geom.type==='SphereGeometry')mesh.layers.enable(1)
  scene.add(mesh);pools.push(mesh)
  return (x,y,z,w,h,d,tint,rx=0,ry=0,rz=0)=>{
   if(mesh.count>=count)return
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
   mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,color.set(tint))
  }
 }
 const box=batch(new T.BoxGeometry(),1100),ball=batch(new T.SphereGeometry(1,13,10),260)
 const glow=batch(new T.BoxGeometry(),650,lit),gem=batch(new T.OctahedronGeometry(),1050,lit)
 const leaf=batch(new T.SphereGeometry(1,7,5),660)
 const ring=batch(new T.TorusGeometry(1,.043,6,34),90,lit)
 const A=new T.Vector3(),B=new T.Vector3(),axis=new T.Vector3(0,1,0),rot=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion()
 function line(a,b,r,tint,lit=false){
  A.set(...a);B.set(...b);const d=B.distanceTo(A);rot.setFromQuaternion(q.setFromUnitVectors(axis,B.sub(A).normalize()),'YXZ')
  ;(lit?glow:box)((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,d,r,tint,rot.x,rot.y,rot.z)
 }
 const dark=0x12172e,white=0xf8e7d9,gold=0xffad24,aqua=0x34f7ff
 function hero(p){
  const x=path(p.s)+p.x,y=height(p.s)+p.y,z=-p.s,coat=p.i?0x10c6c2:0xff6814,fur=p.i?0xd1cee1:0x77768c
  const lean=p.vx*.022,swing=sin(p.walk),bob=p.air?.04:Math.abs(swing)*.069
  const shoot=p.shots.at(-1),powered=shoot&&p.time-shoot.at<.25
  const hx=x+lean,hy=y+1.42+bob
  if(p.shield>0)ring(x,y+1,z,1.1,1.1,1.1,0x6ce5ff,0,p.time*4)
  if(!p.level.holes.some(g=>p.s>=g.a&&p.s<g.b&&(!g.side||p.x*g.side>-.15)))shade(x,height(p.s)+.035,z,2.15,1.6)
  for(const side of [-1,1]){
   const phase=p.air?side*.72:swing*side
   const foot=[x+.18*side,y+.11+.26*Math.max(0,phase),z+phase*.32]
   const knee=[x+.16*side,y+.4+.17*phase,z-.18+.15*phase]
   line([x+.13*side,y+.71+bob,z],knee,.2,dark);line(knee,foot,.16,0x31476a)
   ball(...foot,.16,.113,.238,coat);ball(foot[0],foot[1]-.064,foot[2],.162,.066,.24,white)
   const hand=[hx+side*(powered?.52:p.air?.73:.42),y+(powered?1.14:p.air?1.23:.78+phase*.1)+bob,z+(powered?-.56:-.4*phase)]
   line([hx+.22*side,y+1.08+bob,z],hand,.19,coat)
   ball(...hand,.155,.16,.17,dark);ring(...hand,.139,.139,.139,powered&&shoot.bolt?aqua:gold,PI*.5)
  }
  ball(x+lean*.64,y+.93+bob,z,.346,.409,.273,coat,.12,0,-lean)
  ball(hx,hy,z-.06,.444,.397,.366,fur)
  for(let side of [-1,1]){
   const ex=hx+.314*side
   ball(ex,hy+.29,z-.062,.152,.198,.104,dark,0,0,-side*.45)
   ball(ex,hy+.31,z+.01,.079,.104,.057,fur)
   ball(hx+.34*side,hy-.095,z-.08,.18,.132,.17,white)
  }
  ball(hx,hy+.034,z-.04,.46,.093,.369,p.i?0x753cc2:dark)
  ball(hx,y+1.2+bob,z,.32,.12,.31,coat)
  for(let k=0;k<8;k++){
   const f=k/7,r=.114+.055*sin(f*PI)
   ball(x+(.64*sin(p.time*4)*.3-.54-lean)*f,y+.64+bob-.11*sin(f*PI)+f*f*.36,z+.16+.77*f,r,r,.147,k===7?white:k%2?fur:dark)
  }
 }
 function monster(o,t){
  const boss=o.type==='warden',k=boss?1.88:1,x=path(o.s)+enemyX(o,t),y=height(o.s),z=-o.s
  shade(x,y+.035,z,2.4*k,1.7*k)
  const a=sin(t*4+o.s),b=.06*Math.abs(a),skin=t-(o.hit??-2)<.14?white:boss?0x916cd2:0x42a588
  function lump(dx,h,d,w,r,s,c,rx=0,rz=0){ball(x+dx*k,y+(h+b)*k,z+d*k,w*k,r*k,s*k,c,rx,0,rz)}
  lump(0,.89,0,.41,.51,.27,boss?0x632769:0x313051)
  lump(.04*a,1.56,.05,.475,.443,.393,skin,0,-a*.15)
  lump(0,1.37,.35,.23,.095,.069,dark)
  for(let side of [-1,1]){
   lump(side*.18,1.61,.395,.146,.128,.064,dark)
   gem(x+side*.18*k,y+(1.61+b)*k,z+.454*k,.09*k,.09*k,.064*k,boss?0xff4976:0xcaff35)
   lump(side*.18,.34,side*a*.095,.15,.39,.16,0x201c3b,side*a*.27)
   lump(side*.42,1.02,.34,.134,.14,.46,skin,.16*a*side)
   lump(side*.42,1.54,.04,.104,.138,.09,skin)
   if(boss)gem(x+side*.62,y+3.6,z,.24,.62,.22,gold,0,0,-side*.26)
  }
  if(boss){
   glow(x,y+4.6,z,3.64,.18,.1,0x401c45)
   glow(x,y+4.6,z+.09,3.6*o.hp/o.max,.15,.12,0xff4665)
  }
 }
 const {decorate,reflect}=village(scene,batch,box,glow,leaf,bloom)
 function terrain(p,t){
  decorate(p,t)
  const l=p.level.l,edge=[0x5fe9ff,0xff9635,0xeb8dff,0xffb145][l],stone=[0x544975,0x815461,0x455895,0x604154][l]
  const base=Math.floor(p.s/2)*2
  for(let s=base-24;s<base+96;s+=2){
   const x=path(s+1),y=height(s+1),z=-s-1,angle=Math.atan((height(s+2)-height(s))/2)
   const hole=p.level.holes.find(g=>s>=g.a&&s<g.b)
   for(const side of [-1,1]){
    if(hole&&(!hole.side||side===hole.side))continue
    const cx=x+side*width*.5
    box(cx,y-.36,z,width+.05,.5,2.01,stone,angle)
    box(cx,y-3.66,z,width,6.34,2.07,0x292845)
    box(x+side*width,y+.05,z,.29,.19,2.03,0x9686a0,angle)
    if(s%6===0)glow(x+side*width,y+.16,z,.15,.03,.64,edge,angle)
    if(p.level.holes.some(g=>g.a===s+2))glow(cx,y+.045,z-.83,width-.3,.07,.2,0xff642f,angle)
   }
   if(s%4||s<base-8||s>base+48)continue
   for(let side of [-1,1]){
    if(l===1){
     const rockX=x+side*7
     glow(rockX,y-3,z,2.4,.1,4.1,0xff5214)
     for(let k=0;k<3;k++)gem(rockX+sin(k+s),y+((t+k*.37)%1)*4-3,z+cos(k),.081,.19,.081,gold)
    }
    if(l===2){
     ring(x+side*6,y+3.4,z,1.5,1.5,1.5,edge,.2,t*.53)
     gem(x+side*6,y+3.4,z,.55,1.1,.55,aqua,.1,t)
    }
    const tx=x+side*(5.48+.61*sin(s)),h=2.55+1.08*sin(s*12)
    if(l===3&&s%12===0){
     const a=x+side*4.62
     box(a,y+1.42,z,.125,3,.125,0x242137)
     box(a,y+2.73,z,.52,.12,.52,0x251a2c)
     glow(a,y+3.07,z,.37,.57,.37,0xffcc72)
     box(a,y+3.4,z,.59,.11,.59,0x251a2c)
     bloom(a,y+3.07,z,2.42,0xff9f35,.48)
     shade(a-side*.9,y+.07,z,3.7,4.4,0xff933c,spill)
    }else if(s%12===0){
     box(tx,y+h*.5,z,1.08,h,1.1,0x34305a)
     for(const d of [0,h])box(tx,y+d,z,1.46,.44,1.48,0x75668b)
     glow(tx,y+h*.57,z+.57,.18,h*.59,.08,edge)
     bloom(tx,y+h+.7,z,2.48+sin(t*6+s)*.25,gold,.72)
     gem(tx,y+h+.63,z,.265,.55,.265,gold,.1,.4,sin(t*6+s)*.17)
     gem(tx,y+h+.5,z+.12,.156,.39,.155,0xffef93)
    }
    for(let j=0;j<3;j++){
     const r=sin(s*16+j*3.2)
     leaf(tx+side*(.35+j*.29),y-.21,z+r*2,.3,.46+r*.21,.42,j%2?0x176466:0x218784,r,0,side*(j*.33-.3))
     gem(tx+side*(2+r*3),y+1.3+2*sin(t*.65+s+j*14),z+r*2,.038,.053,.038,j%2?gold:aqua)
    }
   }
  }
  for(const o of p.level.items){
   if(!o.hp||o.s<p.s-4||o.s>p.s+64)continue
   const x=path(o.s)+o.x,y=height(o.s),z=-o.s
   if(o.type==='gem'){
    bloom(x,y+o.y,z,1.68,gold,.58)
    gem(x,y+o.y+.09*sin(t*3+z),z,.27,.43,.25,0xffc431,0,t*2)
    ring(x,y+o.y,z,.38,.46,.36,0xfff4aa,0,t*2)
   }else if(o.type==='crate'){
    shade(x,y+.045,z,3.2,3.2)
    box(x,y+.62,z,1.19,1.24,1.21,0x9c4925)
    for(const side of [-1,1]){
     box(x,y+.62,z+.635,1.49,.14,.09,0xf4ac46,0,0,side*.78)
     box(x,y+.62+.52*side,z+.64,1.2,.12,.12,0xf8c67f)
    }
   }else if(o.type==='pad'){
    box(x,y+.1,z,1.93,.18,1.42,0x077475);ring(x,y+.22,z,.78,.54,.6,aqua,PI/2)
   }else if(o.type==='spikes'){
    for(let j=-2;j<3;j++)gem(x+j*.34,y+.23,z,.2,.56,.23,0xff526e)
   }else monster(o,t)
  }
  const end=p.level.end
  if(end-p.s<80){
   for(let j=0;j<4;j++)ring(path(end),height(end)+1.96,-end,3+j*.2,3+j*.2,1,edge,0,0,t)
   if(p.wave!=null&&p.wave>1.3){
    const s=end-9-(p.wave-1.3)*5.4
    glow(path(s),height(s)+.29,-s,8.24,.23,.33,0xff497b)
   }
  }
 }
 const ink=document.createElement('canvas');ink.width=ink.height=96
 const pen=ink.getContext('2d'),blur=pen.createRadialGradient(48,48,0,48,48,48)
 for(const [k,c] of [[0,'#fff'],[.14,'#ffffffcb'],[.44,'#ffffff48'],[1,'#ffffff00']])blur.addColorStop(k,c)
 pen.fillStyle=blur;pen.fillRect(0,0,96,96)
 const halo=new T.CanvasTexture(ink)
 const blob=batch(new T.PlaneGeometry(),70,new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,opacity:.89}))
 const spill=batch(new T.PlaneGeometry(),22,new T.MeshBasicMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.45}))
 function shade(x,y,z,w,d,col=0x10081f,paint=blob){
  paint(x,y,z,w,d,1,col,-PI/2+Math.atan((height(1-z)-height(-1-z))/2))
 }
 const lights=Array.from({length:72},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(s);return s
 })
 let count=0
 function bloom(x,y,z,size,col,amount){
  if(count>=lights.length)return
  const m=lights[count++];m.position.set(x,y,z);m.scale.setScalar(size);m.visible=true
  m.material.color.set(col);m.material.opacity=amount
 }
 function battle(p,t){
  const sx=path(p.s)+p.x,sy=height(p.s)+p.y

  for(const shot of p.shots){
   const age=(t-shot.at)/.34,tint=shot.bolt?aqua:gold
   bloom(sx+.48,sy+1.2,-p.s-.58,2.4,tint,1-age)
   let start=[sx+.48,sy+1.17,-p.s-.55]
   flash.position.set(sx,sy+1.8,-p.s-1);flash.color.set(tint);flash.intensity=12*(1-age)
   for(const point of shot.points){
    const end=[path(point.s)+point.x,height(point.s)+point.y,-point.s]
    let from=start
    const count=shot.bolt?13:1
    for(let k=1;k<=count;k++){
     const f=k/count,u=sin(f*PI)*.42
     const to=end.map((v,j)=>start[j]+(v-start[j])*f+u*sin(k*27+j*4+Math.floor(t*24)))
     line(from,to,(shot.bolt?.137:.31)*(1-age)+.04,tint,true)
     line([from[0],from[1]+.05,from[2]],[to[0],to[1]+.05,to[2]],.076*(1-age),0xffffff,true)
     if(shot.bolt&&k%4===0)line(to,[to[0]+sin(k)*.82,to[1]+.52,to[2]-.38],.035,aqua,true)
     from=to
    }
    if(!shot.bolt)for(let k=0;k<4;k++){
     const f=(age+k*.25)%1
     ring(...start.map((v,j)=>v+(end[j]-v)*f),.46,.46,.46,gold)
    }
    start=end
   }
  }
  for(const b of p.bursts){
   const f=(t-b.at)/.56,x=path(b.s)+b.x,y=height(b.s)+b.y
   bloom(x,y,-b.s,4.6*(1+f),b.color,1-f)
   if(!b.sent){fx.emit(x,y,-b.s,p.i,b.color===0x49eaff);b.sent=true}
   const size=b.color===0xffda58?.48:1
   if(f<.78)ring(x,y,-b.s,(.24+f*2.5)*size,(.24+f*2.5)*size,1,b.color)
   for(let k=0;k<19;k++){
    const a=k*2.4,r=(1.1+sin(k)*.62)*f*2*size,d=(1-f)*.114*size
    gem(x+cos(a)*r,y+sin(a)*r+1.48*f-f*f*1.3,-b.s+sin(k*4)*r,d,2.8*d,d,k%3?b.color:0xffffff,0,0,a-PI/2)
   }
  }
 }
 let last=0,scale=1,slow=0,frame=0
 return players=>{
  const ratio=Math.min(devicePixelRatio,1.4,Math.sqrt(1550000/(innerWidth*innerHeight)))*scale
  const w=Math.floor(innerWidth*ratio),h=Math.floor(innerHeight*ratio)
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  const time=Math.max(...players.map(p=>p.time))
  slow=Math.max(-90,Math.min(5,slow+(time-last>.043?1:-1)))
  if(slow===5){scale=Math.max(.5,scale-.17);slow=0}
  if(slow===-90){scale=Math.min(1,scale+.08);slow=0}
  if(time<=last){frame=0;fx.reset()}
  else fx.step(time-last)
  last=time
  cam.aspect=w/h;cam.updateProjectionMatrix()
  sky(cam.aspect)
  for(const m of pools)m.count=0
  const p=players[0],s=p.pace??p.s
  scene.fog.color.set([0x544d88,0x955875,0x445790,0x544879][p.level.l])
  count=0;flash.intensity=0
  for(const m of lights)m.visible=false
  terrain({...p,s},time)
  for(const heroState of players){
   if(heroState.y>-5)hero(heroState)
   battle(heroState,time)
  }
  for(const m of pools){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  const x=path(s),y=height(s)
  sun.target.position.set(x,y,-s-6);sun.position.set(x-13,y+19,-s+3)
  const r=p.level.rescue
  follow(cam,s,players.length,Math.max(...players.map(q=>q.y),0),Math.max(0,...players.map(q=>s-q.s)),r?.drop||0)
  // Reduce reflection work on slower devices without dropping input updates.
  frame++
  if(scale>.75||frame%2===0||time===0)reflect(renderer,scene,cam,s,p.level.l,scale)
  renderer.setViewport(0,0,w,h)
  renderer.render(scene,cam)
  fx.draw(cam)
 }
}
