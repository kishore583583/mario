import {relief,pavement,foliage,leaves} from './weather.js?v=64'
import * as T from '../animal-run/vendor/three.module.min.js'
import {path,height,width} from './play.js?v=64'
const {sin,cos,PI}=Math
function surface(kind){
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')
 let seed=123
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle=kind==='grass'?'#556559':'#454153';g.fillRect(0,0,512,512)
 if(kind!=='grass'){
  const wood=kind==='wood',h=wood?64:48
  for(let y=0;y<512;y+=wood?64:32){
   const w=wood?512:64
   for(let x=wood?0:-(y%64)/32*32;x<512;x+=w){
    const shade=45+rand()*18
    g.fillStyle=wood?'hsl(19 39% '+(shade*.75)+'%)':'hsl(228 12% '+shade+'%)'
    g.strokeStyle='#ffffff55';g.lineWidth=1.6
    g.beginPath();g.roundRect(x+1,y+1,w-2,wood?h-3:30,wood?2:5+rand()*4);g.fill();g.stroke()
    if(wood)for(let i=0;i<110;i++){
     g.fillStyle=rand()<.5?'#35140b55':'#ffd79922';g.fillRect(rand()*512,y+rand()*64,rand()*200,1+rand()*2)
    }
   }
  }
 }
 for(let j=0;j<45000;j++){
  g.fillStyle=rand()<.5?'#16132c28':'#fff4d81e'
  g.fillRect(rand()*512,rand()*512,rand()*4,rand()*(kind==='grass'?11:3))
 }
 const m=new T.CanvasTexture(c);m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
 return new T.MeshStandardMaterial({map:m,...relief(g,kind,rand),roughness:.96,side:T.DoubleSide})
}
export function village(scene,batch,box,glow,leaf,bloom){
 const road=surface('road'),moss=surface('grass'),wood=batch(new T.BoxGeometry(),580,surface('wood'))
 const mist=document.createElement('canvas');mist.width=mist.height=64
 const pen=mist.getContext('2d'),gradient=pen.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'#ffffffaa');gradient.addColorStop(.52,'#ffffff58');gradient.addColorStop(1,'#ffffff00')
 pen.fillStyle=gradient;pen.fillRect(0,0,64,64)
 const smoke=batch(new T.PlaneGeometry(),96,new T.MeshBasicMaterial({map:new T.CanvasTexture(mist),transparent:true,opacity:.42,depthWrite:false}))
 const clock={value:0},drift=leaves(batch),reflect=pavement(road)
 const trees=[0,1].map(i=>{
  const map=new T.TextureLoader().load('../ridge/fall-trees.webp')
  map.colorSpace=T.SRGBColorSpace;map.repeat.x=i?.414:.584;map.offset.x=i?.586:0
  return batch(new T.PlaneGeometry(),100,foliage(map,clock))
 })
 const banks=[],runoff=new T.Mesh(new T.PlaneGeometry(70,650),new T.MeshBasicMaterial({color:0x25588c}))
 runoff.rotation.x=-PI/2;runoff.position.set(0,-9,-232);scene.add(runoff)
 let stage=-1
 function rebuild(level){
  stage=level.l
  for(const mesh of banks){scene.remove(mesh);mesh.geometry.dispose()}
  banks.length=0
  road.color.set([0xb0a2ad,0xd3a792,0x98accc,0x9692ab][stage])
  moss.color.set([0x91ced6,0xe6a764,0x88aeef,0xb6a395][stage])
  runoff.material.color.set([0x285ea2,0xff4d17,0x744acd,0x393455][stage])
  for(const side of [-1,1])for(const ground of [false,true]){
   const cols=ground?[width,5,7,11,14,17,21,26,35]:[0,3.4,3.95,width]
   const v=[],uv=[],tri=[],shade=[],n=cols.length
   for(let s=-30;s<=level.end+105;s++){
    const skip=!ground&&level.holes.some(h=>s>=h.a&&s<h.b&&(!h.side||h.side===side))
    for(let j=0;j<n;j++){
     const r=cols[j],slope=Math.max(0,r-10)
     const hill=ground?-.17+.1*sin(r*4+s*.4)+slope*(.18+.085*sin(s*.095+side)+.042*cos(s*.19+r)) : 0
     const i=v.length/3
     v.push(path(s)+side*r,height(s)+hill,-s);uv.push(side*r/5,s/5)
     const ao=ground?.66+.23*sin(s*.7+r)*cos(r*2.1):[1,1,.77,.46][j]
     shade.push(ao,ao,ao)
     if(s<level.end+105&&!skip&&j+1<n)tri.push(i,i+1,i+n,i+n,i+1,i+n+1)
    }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
   road.vertexColors=moss.vertexColors=true
   if(side<0)tri.reverse()
   geo.setIndex(tri);geo.computeVertexNormals()
   const mesh=new T.Mesh(geo,ground?moss:road);mesh.receiveShadow=true;scene.add(mesh);banks.push(mesh)
  }
 }
 function cabin(x,y,z,side,t){
  const angle=-side*(.77+.21*sin(z)),beam=0x391f28
  const warmth=[0xffb151,0xffdb8d,0xff964c][Math.abs(z/4)%3]
  function put(fn,a,b,c,w,h,d,color,rz=0){
   fn(x+a*cos(angle)+c*sin(angle),y+b,z-a*sin(angle)+c*cos(angle),w,h,d,color,0,angle,rz)
  }
  put(box,0,-.44,0,5.7,1.5,4.5,0x514354)
  put(wood,0,1.7,0,5.4,3,4,0xffffff)
  put(wood,0,1,2.1,1.15,2.5,.21,0x965f56)
  put(box,1.45,4.23,-.6,.68,2.3,.82,0x594051)
  for(let j=0;j<5;j++)put(wood,0,3.37+j*.32,0,5-j*1.04,.34,4,0xc99e8a)
  for(const k of [-1,1]){
   put(box,k*1.53,3.85,0,3.8,.3,5.2,stage===3?(z%24?0x582335:0x163546):0x263047,-k*.57)
   put(wood,k*1.53,3.83,2.61,3.91,.31,.19,0xc59684,-k*.57)
   put(wood,k*2.59,1.62,2,.26,3.36,.31,beam)
   for(const wall of [0,1]){
    const a=k*(wall?2.72:1.57),c=wall?.65:2.065
    put(glow,a,1.82,c,wall?.09:1.24,1.33,wall?1.24:.09,warmth)
    put(box,a,1.82,c,wall?.16:.085,1.45,wall?.085:.16,beam)
    for(const h of [-.68,0,.68])put(box,a,1.82+h,c,wall?.18:1.4,.1,wall?1.4:.18,beam)
   }
   bloom(x+k*1.57*cos(angle)+2.25*sin(angle),y+1.82,z-k*1.57*sin(angle)+2.25*cos(angle),2.45,0xff8429,.37)
  }
  if(stage===3){
   put(glow,0,3.7,2.04,.64,.65,.09,warmth)
   put(box,0,3.7,2.14,.064,.74,.08,beam)
   put(box,0,3.7,2.14,.72,.055,.08,beam)
   for(let j=0;j<3;j++)put(wood,0,.25-j*.145,2.36+j*.28,2,.2,.38,0xbe8664)
   for(const k of [-1,1])put(wood,k*.98,1.46,2.73,.14,2.51,.14,0xc79b87)
   put(box,0,2.67,2.55,2.45,.21,1.38,0x422435)
  }
  for(let j=0;j<7;j++){
   const f=(t*.29+j/7+Math.abs(sin(z)))%1
   const radius=.74+1.6*f
   smoke(x+1.45*cos(angle)-.6*sin(angle)+f*f*1.5+.16*f*sin(z+t*2+5*f),y+5.3+f*2.78,z-1.45*sin(angle)-.6*cos(angle),radius,radius,1,0xafadce)

  }
 }
 function decorate(p,t){
  clock.value=t;drift(p,t)
  if(stage!==p.level.l)rebuild(p.level)
  const base=Math.floor(p.s/4)*4
  for(let s=base-12;s<base+96;s+=4)for(const k of [-1,1]){
   const x=path(s),y=height(s),z=-s
   const lane=stage===3?(s+(k===1?4:0)+240)%12:(s+(k===1?12:0)+240)%24
   if(s>base+48){
    // Distant cabins keep a lit silhouette with fewer parts.
    if(!lane){
     const cx=x+k*8.7
     wood(cx,y+1.28,z,5.4,4,4,0xdeb5a3)
     for(let row=0;row<4;row++)wood(cx,y+3.4+row*.34,z,4.6-row*1.09,.38,4,0xb99a8e)
     for(const a of [-1,1]){
      box(cx+1.5*a,y+3.9,z,3.8,.36,5,0x31253f,0,0,-a*.54)
      glow(cx+1.35*a,y+1.8,z+2.05,1.2,1.3,.12,0xffbd6b)
     }
    }
    continue
   }
   if(lane===0)cabin(x+k*(stage===3?8.35:8.95),y,z,k,t)
   if(stage===3&&s%24===8){
    wood(x+4.66*k,y+2.9,z,.2,6,.2,0x935d43)
    for(let i=0;i<10;i++){
     const u=(i+.5)/10,b=y+4.58+1.22*u*u
     box(x+k*4.66*u,b,z,.49,.038,.04,0x331a32,0,0,k*Math.atan(.524*u))
     if(i%2){
      glow(x+k*4.66*u,b-.16,z,.16,.28,.16,i%4===1?0xffb035:0xffeabb)
      if(i===5)bloom(x+k*4.66*u,b-.16,z,1.4,0xff9025,.35)
     }
    }
   }
   for(let j=0;j<2;j++){
    if(j ? (s+4*k+120)%12!==0 : lane!==(stage===3?8:12)||s<p.s-2)continue
    const h=6.1+1.6*sin(s+k+j)+j*2.7
    trees[(s/4+j+100)%2](x+k*(9.9+j*6+sin(s)),y+h*.47+j,z+cos(s+k),h*.74,h,1,[0x9376ad,0xffb474,0x8788da,0xff9b65][stage],0,-k*.32)
   }
   const a=x+4.68*k
   if(lane>=4&&lane<=(stage===3?4:16)){
    wood(a,y+.49,z,.22,1.48,.24,0xa78378)
    for(const h of [.4,.87])wood(path(s+2)+4.68*k,height(s+2)+h,z-2,.14,.16,4.21,0xddc6aa,Math.atan((height(s+4)-y)/4),Math.atan((x-path(s+4))/4))
   }
   for(let j=0;j<4;j++){
    const r=sin(s*3+j*4+k)
    leaf(a+k*(.56+r*.46),y-.08,z+j*.96,.32+r*.09,.2+r*.13,.39,j%3?0x285050:0x574868,r,.3)
   }
  }
 }
 return {decorate,reflect}
}
