import * as T from '../animal-run/vendor/three.module.min.js'
import {crossing,half,hole,stride,breakSide} from './crossings.js?v=59'
export function lodges(parent,L,w,X,Y,put,box,paint,rand,l){
 const log=new T.CylinderGeometry(1,1,1,10),sphere=new T.SphereGeometry(1,12,9)
 const wood=0x854124,bark=0x572f21,dark=0x29222a,copper=0xbe7041,iron=0x293539,light=0xffc46d
 const beam=(c,x,y,z,a,b,d,rx=0,ry=0,rz=0)=>put(box,c,x,y,z,a,b,d,rx,ry,rz)
 const pole=(c,x,y,z,r,h,rz=0,ry=0)=>put(log,c,x,y,z,r,h,r,0,ry,rz)
 const spots=[]
 for(let z=36,j=0;z<L;z+=stride,j++){
  const extent=half(z),exit=z+extent
  const bank=(j+l)%2?-1:1,H=Y(z)
  // Individually cut planks conform to the winding center line.
  for(let k=0;k<extent*4;k++){
   const s=z-extent+.25+k*.5
   const side=hole(s),span=w+.58
   const edge=.36+.19*rand()
   const plank=side?span+edge:2*span
   const mid=X(s)-side*(span-edge)/2
   if(side){
    beam(0x542719,X(s)+side*(edge+.11),H-.25,-s,.6,.095,.39,0,0,-side*.89)
    beam(0xffbb27,X(s)+side*(edge-.22),H+.014,-s,.16,.022,.46)
   }
   beam([0x99512c,0xad6237,0xa35932,0x894221][Math.floor(rand()*4)],mid,H-.102,-s,plank,.21,.493)
  }
  for(const side of [-1,1]){
   for(let k=-extent;k<=extent;k+=2){
    const s=z+k,x=X(s)+side*(w+.33)
    if(side===breakSide(z)&&Math.abs(k)<4)continue
    if(side===breakSide(z)&&k===-4){
     for(let b=0;b<6;b++)beam(b%2?0x241f25:0xffbb27,x-side*(.24+b*.46),H+.6,-s,.46,.38,.13)
     pole(dark,x-side*2.64,H+.39,-s,.06,.77)
    }
    pole(bark,x,H-.46,-s,.111,2.7)
    pole(copper,x,H+.92,-s,.138,.095)
    if(k%6===0){pole(dark,x,H+1.11,-s,.091,.31);pole(light,x,H+1.12,-s,.101,.215)}
    if(k<extent){
     const dx=X(s+2)-X(s)
     for(const y of [.42,.82,-.14])beam(y===.82?copper:bark,x+dx*.5,H+y,-s-1,.135,y<0?.32:.112,Math.hypot(dx,2)+.03,0,-Math.atan(dx/2))
    }
   }
  }
  const s=exit+5,cx=X(s)+bank*(w+5.9),cz=-s,y=H+.74
  // Stone footing, timber walls and a deep porch facing the canal.
  beam(0x625152,cx,y-2,cz,7,3.9,6)
  beam(wood,cx,y,cz+.7,7.7,.26,7.7)
  beam(bark,cx,y+1.8,cz,6.9,3.55,5.9)
  for(let k=0;k<13;k++)pole(k%2?wood:0x9c5131,cx,y+.24+k*.265,cz+2.97,.153,7.22,Math.PI/2)
  for(let k=0;k<9;k++)beam(wood,cx,y+3.58+k*.25,cz,6.96-k*.78,.26,6)
  for(const d of [-1,1]){
   beam(iron,cx+d*2.05,y+4.36,cz+.6,4.98,.26,8.2,0,0,-d*.58)
   beam(0x683021,cx+d*2.05,y+4.24,cz+4.74,4.99,.26,.21,0,0,-d*.58)
   beam(bark,cx+3.13*d,y+1.86,cz+4.05,.22,3.55,.22)
   beam(dark,cx+d*2,y+1.9,cz+3.12,1.66,1.72,.18)
   beam(light,cx+d*2,y+1.9,cz+3.23,1.39,1.45,.052)
   beam(bark,cx+d*2,y+1.9,cz+3.27,.08,1.5,.08)
   beam(bark,cx+d*2,y+1.9,cz+3.27,1.45,.08,.08)
   beam(dark,cx+3.47*d,y+1.86,cz, .12,1.64,2.3)
   beam(light,cx+3.55*d,y+1.86,cz,.055,1.34,2.02)
   beam(bark,cx+3.59*d,y+1.86,cz,.075,1.45,.11)
  }
  beam(dark,cx,y+1.36,cz+3.13,1.39,2.6,.21)
  beam(wood,cx,y+1.34,cz+3.25,1.12,2.47,.07)
  beam(light,cx,y+1.92,cz+3.3,.72,.75,.04)
  beam(0x634036,cx+bank*1.95,y+5.4,cz,.78,2.65,.87)
  beam(dark,cx+bank*1.95,y+6.7,cz,.96,.21,1.03)
  // Camp grill on a small waterside platform opposite the lodge.
  const gx=X(exit+2)-bank*(w+2.3),gz=-exit-2,gy=H+.51
  beam(bark,gx,gy-.18,gz,3.55,.34,3.45)
  for(const d of [-1,1])for(const a of [-1,1]){
   pole(bark,gx+d*1.47,gy-.9,gz+a*1.44,.13,1.8)
   pole(iron,gx+d*.54,gy+.44,gz+a*.31,.047,.94)
  }
  beam(dark,gx,gy+.91,gz,1.65,.41,.96)
  beam(0xff5820,gx,gy+1.125,gz,1.48,.038,.84)
  for(let k=-6;k<=6;k++)beam(iron,gx+k*.118,gy+1.17,gz,.048,.04,.97)
  for(let k=-1;k<=1;k++)put(sphere,0xc86827,gx+k*.43,gy+1.245,gz,.18,.08,.32)
  beam(iron,gx,gy+1.46,gz-.54,1.67,.87,.12,-.31)
  spots.push({z,exit,bank,grill:[gx,gy+1.32,gz],chimney:[cx+bank*1.95,y+6.83,cz]})
  // Fallen tree with broken limbs and an exposed cut end along the bank.
  const a=exit+23,tx=X(a)+bank*(w+2.4),ty=Y(a)+.56
  const angle=.28*bank
  put(log,bark,tx,ty,-a,.48,6.6,.48,Math.PI/2+.13,angle)
  put(log,0xe4ab64,tx+3.29*Math.sin(angle),ty-.43,-a+3.29*Math.cos(angle),.395,.055,.395,Math.PI/2+.13,angle)
  for(let k=-1;k<=1;k++)pole(bark,tx+k*.45,ty+.57,-a+k*1.48,.106,1.6,.48*(k||1))
 }
 // Pool one articulated bear and smoke plume per viewport, including distant riders.
 const bear=new T.Group();parent.add(bear)
 const legs=[]
 function oval(c,x,y,z,a,b,d){
  const m=new T.Mesh(sphere,new T.MeshStandardMaterial({color:c,roughness:.95}))
  m.position.set(x,y,z);m.scale.set(a,b,d);bear.add(m);return m
 }
 const fur=0x47261c,deep=0x2b1918
 oval(fur,0,1.03,0,1.04,.65,.56);oval(fur,.51,1.21,0,.61,.61,.58)
 oval(deep,1.01,1.28,0,.5,.47,.48)
 oval(0xa56742,1.39,1.16,0,.31,.19,.27)
 oval(0x1c1214,1.63,1.22,0,.115,.105,.16)
 for(const d of [-1,1]){
  oval(deep,.92,1.65,d*.31,.16,.17,.135)
  oval(0x130e11,1.36,1.4,d*.25,.06,.067,.058)
  for(const f of [-1,1])legs.push(oval(deep,.62*f,.52,d*.306,.25,.56,.216))
 }
 const cub=bear.clone();cub.scale.setScalar(.61);parent.add(cub)
 const puff=paint(64,g=>{
  const a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#fff');a.addColorStop(.58,'#ffffff75');a.addColorStop(1,'#ffffff00')
  g.fillStyle=a;g.fillRect(0,0,64,64)
 })
 const smoke=Array.from({length:30},()=>{
  const m=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xffefe0,depthWrite:false,transparent:true}))
  parent.add(m);return m
 })
 return (s,t)=>{
  const spot=spots.find(p=>p.exit>s-16&&p.exit<s+94)
  const show=!!spot&&spot.exit-s<92
  bear.visible=cub.visible=show
  for(const m of smoke)m.visible=show
  if(!show)return
  const {z,bank,grill,chimney}=spot
  const walk=t*.62+z,B=spot.exit+8+2.2*Math.sin(walk)
  bear.position.set(X(B)-bank*(w+1.85),Y(B)+.15,-B)
  bear.rotation.y=(bank===1?0:Math.PI)+bank*(.78*Math.cos(walk)-.34)
  const C=B+2.15
  cub.position.set(X(C)-bank*(w+1.48),Y(C)+.14,-C)
  cub.rotation.y=(bank===1?0:Math.PI)-bank*.65
  legs.forEach((m,k)=>{
   const side=k===1||k===2?-1:1
   m.rotation.z=.34*Math.sin(t*4.1)*side
   cub.children[bear.children.indexOf(m)].rotation.z=.38*Math.sin(t*5.1)*side
  })
  smoke.forEach((m,i)=>{
   const stove=i<19,origin=stove?grill:chimney
   const f=(i*.618+t*(stove?.31:.21))%1
   m.position.set(origin[0]+f*(1.58+.6*Math.sin(t*2+f*6)),origin[1]+f*(stove?3.9:5.3),origin[2]+.42*Math.cos(i+f*6)*f)
   m.scale.setScalar(.44+f*2.16);m.material.opacity=(1-f)*(stove?.45:.3)
  })
 }
}
