import * as T from '../animal-run/vendor/three.module.min.js'
import {lake} from './lake.js'
import {bend} from './race.js'
const {sin,cos,PI}=Math
const palette=[0xff5914,0x13d6cc,0xffeece,0x384990,0xb63145],ink=0x142237,white=0xfffaf1
export function view(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.1,180)
 const loader=new T.TextureLoader(),bg=loader.load('../ski/peaks.png')
 bg.colorSpace=T.SRGBColorSpace;scene.background=bg
 scene.fog=new T.FogExp2(0xffdfb8,.013)
 const sun=new T.DirectionalLight(0xffdeaa,2.25);sun.position.set(-12,13,6)
 scene.add(sun,new T.HemisphereLight(0xc8edff,0x826b6d,1.8))
 const water=lake(renderer,scene)
 const dummy=new T.Object3D(),color=new T.Color(),batches=[]
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,10,7)
 function batch(geo,max,mat=new T.MeshStandardMaterial({roughness:.65})){
  const m=new T.InstancedMesh(geo,mat,max);m.frustumCulled=false;batches.push(m);scene.add(m)
  return (x,y,z,w,h,d,c,a=0,b=0,f=0)=>{
   if(m.count>=max)return
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(a,b,f,'YXZ');dummy.updateMatrix()
   m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,color.set(c))
  }
 }
 const box=batch(cube,1600),rock=batch(sphere,340),lit=batch(cube,480,new T.MeshBasicMaterial())
 const tree=[0,1].map(i=>{
  const map=loader.load('../ridge/fall-trees.webp')
  map.colorSpace=T.SRGBColorSpace;map.repeat.x=i?.414:.584;map.offset.x=i?.586:0
  return batch(new T.PlaneGeometry(),200,new T.MeshBasicMaterial({map,alphaTest:.34,side:T.DoubleSide}))
 })
 const foamCanvas=document.createElement('canvas');foamCanvas.width=foamCanvas.height=128
 const ctx=foamCanvas.getContext('2d')
 for(let i=0;i<1100;i++){
  const a=i*2.4,r=Math.random()**.62*63
  ctx.fillStyle='rgba(255,255,255,'+(1-r/64)*.66+')'
  ctx.beginPath();ctx.arc(64+r*sin(a),64+r*cos(a),Math.random()*6,0,7);ctx.fill()
 }
 const froth=batch(new T.PlaneGeometry(),950,new T.MeshBasicMaterial({map:new T.CanvasTexture(foamCanvas),transparent:true,depthWrite:false,opacity:.64,side:T.DoubleSide}))
 const drop=batch(sphere,650,new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false}))
 const fleet=palette.map((paint,i)=>{
  const body=new T.Group();scene.add(body)
  const shell=new T.MeshStandardMaterial({color:paint,metalness:.2,roughness:.24})
  function part(geo,col,x,y,z,w,h,d,rx=0,ry=0){
   const m=new T.Mesh(geo,col.isMaterial?col:new T.MeshStandardMaterial({color:col,roughness:.37}))
   m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.set(rx,ry,0);body.add(m);return m
  }
  const slab=(...args)=>part(cube,...args)
  const geo=new T.BoxGeometry(2.32,.98,4.9,5,3,12),v=geo.attributes.position
  for(let j=0;j<v.count;j++){
   const nose=Math.max(0,-v.getZ(j)/2.45),bottom=.49-v.getY(j)
   v.setX(j,v.getX(j)*(1-.76*nose*nose)*(1-.26*bottom));v.setY(j,v.getY(j)+.51*nose*nose)
  }
  geo.computeVertexNormals();part(geo,shell,0,.29,0,1,1,1)
  slab(ink,0,.14,2.46,2,.14,.1);slab(ink,0,.81,1.67,1.3,.08,1)
  for(let j=0;j<6;j++)slab(0x505765,0,.865,1.36+j*.133,1.16,.03,.043)
  slab(ink,0,.82,0,1.75,.13,2)
  for(const k of [-1,1]){
   slab(ink,k*.88,1.45,.93,.08,1.48,.1,-.15)
   slab(ink,k*.47,1.05,.43,.69,.64,.24,-.18)
   part(sphere,shell,k*.46,1.25,0,.33,.43,.29)
   part(sphere,k===1?white:ink,k*.46,1.63,-.04,.267,.27,.27)
   part(sphere,0x213c58,k*.46,1.64,-.12,.273,.094,.245)
   slab(ink,k*.78,.5,2.48,.49,.27,.05)
   slab(new T.MeshBasicMaterial({color:0xff4224}),k*.78,.51,2.52,.39,.17,.03)
   slab(white,k*.79,.825,1.72,.093,.05,1.38)
   slab(ink,k*.52,.05,2.62,.32,.36,.48)
   slab(ink,k*1.27,2.2,1.09,.07,.3,.52)
  }
  slab(shell,0,2.2,1.09,2.55,.1,.48);slab(white,0,2.26,1.09,1.02,.04,.5)
  slab(ink,.89,2.35,1,.027,1.6,.027)
  const plate=document.createElement('canvas');plate.width=256;plate.height=100
  const g=plate.getContext('2d');g.fillStyle='white';g.fillRect(0,0,256,100);g.fillStyle='#101c29';g.font='italic bold 98px sans-serif';g.textAlign='center';g.fillText([27,63,14,85,39][i],128,85)
  const sign=new T.MeshBasicMaterial({map:new T.CanvasTexture(plate)})
  slab(sign,0,.48,2.5,.91,.36,.04);slab(sign,0,2.18,1.35,.67,.24,.025)
  return body
 })
 function shore(s,level){
  const base=Math.floor(s/5)*5
  for(let u=base-30;u<base+130;u+=5)for(const side of [-1,1]){
   const x=bend(u),z=-u,a=x+side*10,j=u/5,house=(j+side+300)% (level?3:8)===0
   rock(a+side*9,-1.6,z,10.3,2.55,6,level?0x937f60:0x798147)
   rock(a+side*22,0,z,14,5+2*sin(u),9,0x626e46)
   for(let i=0;i<3;i++)rock(a+side*(.86+sin(i+u)*.44),.05,z+2*i,1.1,.65+.26*cos(i+u),1.3,i%2?0x726963:0x948475,.2,i)
   for(let i=0;i<3;i++){
    if(i===0&&house)continue
    const h=8+2.5*cos(j*34+i)+i*1.9
    tree[Math.abs(j+i+side)%2](a+side*(4+i*4+sin(j)),h*.48+i,z+1.7*sin(i+j),h*.8,h,1,i===1?0xf4c191:0xffe7c9,0,-side*.4)
   }
   if(!house)continue
   const cx=a+side*5.3,H=level?6:4.6
   box(cx,H/2,z,6,H,6,j%2?0xe6c493:0xd79f71)
   for(const k of [-1,1]){
    box(cx+1.58*k,H+.84,z,4.08,.29,6.9,j%2?0x4b3837:0x803d29,0,0,-k*.56)
    for(let f=0;f<2;f++){
     const y=H*(.32+f*.44)
     for(const wall of [0,1]){
      const wx=cx+(wall?-side*3.05:1.46*k),wz=z+(wall?1.46*k:3.05)
      lit(wx,y,wz,wall?.13:1.1,1.33,wall?1.1:.13,0xffdb8e)
      box(wx,y,wz,.18,1.45,.18,0x432c28)
     }
    }
    box(cx+2.94*k,H/2,z+3,.19,H,.17,0x51352b)
    box(cx-side*3,H/2,z+2.94*k,.17,H,.19,0x51352b)
   }
   for(let j=0;j<5;j++)box(cx,H+.17+j*.33,z,5.8-j*1.1,.36,6,0x905637)
   box(cx,H*.53,z,6.26,.21,6.26,0x523224)
   box(cx+1.93,H+1.26,z,.68,2.8,.8,0x705550)
   for(let i=0;i<12;i++)box(a+side*1.45,.52,z-2+i*.35,4.2,.18,.326,0x975e3c)
   for(const k of [-1,1])box(a-side*.55,.49,z+k*1.83,.25,2.05,.25,0x523226)
  }
 }
 let quality=1,last=0,slow=0
 return r=>{
  const humans=r.boats.slice(0,r.n),s=Math.min(...humans.map(b=>b.s)),t=r.t
  if(t-last>.047&&++slow>=6){quality=Math.max(.56,quality-.15);slow=0}last=t
  const scale=Math.min(1.5,devicePixelRatio,Math.sqrt(1400000/innerWidth/innerHeight))*quality
  const w=Math.floor(innerWidth*scale),h=Math.floor(innerHeight*scale)
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  cam.aspect=w/h;cam.fov=cam.aspect<1?68:54;cam.updateProjectionMatrix()
  bg.repeat.x=Math.min(1,cam.aspect*.47);bg.offset.x=.5-bg.repeat.x/2
  const d=Math.max(r.n===1?8.6:12,(r.n===1?5:19)/cam.aspect)
  const center=bend(s)+(r.n===1?humans[0].x*.84:0)
  cam.position.set(center,4.3+.27*(d-8),-s+d)
  cam.lookAt(center*.58+bend(s+15)*.42,1,-s-8)
  for(const m of batches)m.count=0
  shore(s,r.level)
  for(const b of r.boats){
   const body=fleet[b.i],x=bend(b.s)+b.x,z=-b.s
   body.visible=b.s>s-8&&b.s<s+99
   if(!body.visible)continue
   const yaw=-Math.atan((bend(b.s+1)-bend(b.s-1))*.5+b.dx/30)
   body.position.set(x,b.air+.055*sin(t*8+b.i),z);body.rotation.set(.032*sin(t*7)+b.vy*.035,yaw,-b.dx*.021+.035*sin(t*4),'YXZ')
   if(b.air>.38||b.v<1||b.place)continue
   for(const k of [-1,1]){
    for(let j=0;j<30;j++){
     const f=(j+(t*14)%1)/30,rise=b.s-f*14
     froth(bend(rise)+b.x+k*(.73+f*2.8)-b.dx*f*.23,.049,z+1.2+f*14,1.65+f*2,2.9,1,b.boost?0x98faff:0xffffff,-PI/2,0,j*.85)
    }
    for(let j=0;j<52;j++){
     const f=(t*1.97+j*.618)%1,a=.04+.04*sin(j*42),off=f*(1+.6*sin(j*14))
     drop(x+k*(.89+off*1.6)+sin(yaw)*1.6,.12+sin(f*PI)*(.48+.51*sin(j)+.37),z+1.2+f*6,a,.048+a,a,white)
    }
   }
  }
  for(const o of r.items){
   if(o.s<s-5||o.s>s+88)continue
   const x=bend(o.s)+o.x,z=-o.s
   if(o.type==='rock'){rock(x,0,z,1.15,1.12,1.19,0x63594d,.3,o.s);continue}
   const ramp=o.type==='ramp'
   if(ramp)box(x,.36,z,3.85,.23,3.4,0xb04e1e,.29)
   for(const k of [-1,1]){
    for(let j=0;j<3;j++)lit(x+.65*k,(ramp?.47:.1)+(ramp?.29:0)*(1-j),z+j-1,1.68,.09,.31,ramp?0xffda5b:0x34ffec,ramp?.29:0,-k*.61)
    box(x+2.12*k,.37,z,.24,1.12,.24,ramp?0xff7616:0x00b9b8)
   }
  }
  const end=bend(r.end)
  if(r.end-s<99){
   for(const k of [-1,1])box(end+9*k,3,-r.end,.5,6,.5,ink)
   for(let j=0;j<24;j++)for(let k=0;k<2;k++)box(end-8.625+j*.75,5.8+k*.75,-r.end,.76,.76,.3,(k+j)%2?white:ink)
  }
  for(const m of batches){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  water(cam,s,t);renderer.render(scene,cam)
 }
}
