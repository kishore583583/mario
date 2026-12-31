import {powderMaterial} from './powder.js'
import * as T from '../animal-run/vendor/three.module.min.js'
import {hazardX,safeWidth} from './tour.js'
export function alpine(scene,ground,center){
 const world=new T.Group();scene.add(world)
 const ice=new T.MeshStandardMaterial({color:0x72b8d5,roughness:.38,side:T.DoubleSide,emissive:0x123750})
 const frost=new T.MeshStandardMaterial({color:0xdaefff,roughness:.82,emissive:0x263748})
 const glow=new T.MeshBasicMaterial({color:0xb6ffff})
 const amber=new T.MeshBasicMaterial({color:0xff7222})
 const ballGeo=new T.IcosahedronGeometry(1,2)
 const v=ballGeo.attributes.position
 for(let i=0;i<v.count;i++){
  const a=1+.045*Math.sin(11*v.getY(i)+3*v.getX(i))*Math.cos(9*v.getZ(i))
  v.setXYZ(i,v.getX(i)*a,v.getY(i)*a,v.getZ(i)*a)
 }
 ballGeo.computeVertexNormals()
 function mesh(g,m,host=world){let b=new T.Mesh(g,m);host.add(b);return b}
 const arch=new T.Group();world.add(arch)
 const roof=new T.PlaneGeometry(1,1,36,48),pos=roof.attributes.position
 const tunnel=mesh(roof,ice,arch);tunnel.frustumCulled=false;tunnel.receiveShadow=true
 const ribs=Array.from({length:9},(_,i)=>{
  const o=mesh(new T.TorusGeometry(1,i===0||i===8?.065:.012,6,42,Math.PI),i===0||i===8?frost:glow,arch)
  o.scale.set(17.35,8.25,4)
  return o
 })
 const spikes=new T.InstancedMesh(new T.ConeGeometry(1,1,7),frost,100);spikes.frustumCulled=false;arch.add(spikes)
 const dummy=new T.Object3D()
 let cached
 function tunnelAt(range){
  arch.visible=!!range
  if(!range||range===cached)return
  cached=range
  const [a,b]=range
  for(let j=0;j<=48;j++){
   const s=a+(b-a)*j/48,x=center(s)
   for(let i=0;i<=36;i++){
    const u=i*Math.PI/36,r=1+.032*Math.sin(i*61+j*3)
    pos.setXYZ(j*37+i,x+18*r*Math.cos(u),ground(x,s)-1.5+10.5*r*Math.sin(u),-s)
   }
  }
  pos.needsUpdate=true;roof.computeVertexNormals()
  ribs.forEach((o,j)=>{const s=a+(b-a)*j/8,x=center(s);o.position.set(x,ground(x,s),-s)})
  for(let j=0;j<100;j++){
   const s=a+(b-a)*((j*37)%100)/100,x=center(s),u=Math.sin(j*87)*.81
   dummy.position.set(x+u*16,ground(x,s)+8.38-3.7*u*u,-s)
   dummy.scale.set(.16+.11*Math.sin(j),1.35+Math.sin(j*37),.21)
   dummy.rotation.z=Math.PI;dummy.updateMatrix();spikes.setMatrixAt(j,dummy.matrix)
  }
  spikes.instanceMatrix.needsUpdate=true
 }
 const hazards=Array.from({length:5},()=>{
  const ball=mesh(ballGeo,frost);ball.castShadow=true
  const warning=mesh(new T.RingGeometry(.83,1,32),amber)
  warning.rotation.x=-Math.PI/2
  return {ball,warning}
 })
 const bank=new T.InstancedMesh(ballGeo,frost,180);bank.frustumCulled=false;world.add(bank)
 const haze=new T.BufferGeometry(),xyz=new Float32Array(540),radii=new Float32Array(180),opacity=new Float32Array(180)
 for(const [key,attr,size] of [['position',xyz,3],['radius',radii,1],['opacity',opacity,1]])haze.setAttribute(key,new T.BufferAttribute(attr,size))
 const cloud=new T.Points(haze,powderMaterial());cloud.frustumCulled=false;world.add(cloud)
 const finish=new T.Group();world.add(finish)
 const banner=mesh(new T.BoxGeometry(34,1.55,.24),new T.MeshBasicMaterial({color:0x132e44}),finish);banner.position.y=6
 for(let i=0;i<44;i++){
  const block=mesh(new T.BoxGeometry(.77,.77,.27),glow,finish)
  block.position.set((i-21.5)*.77,6+(i%2?.385:-.385),0)
 }
 for(const side of [-1,1])mesh(new T.CylinderGeometry(.22,.26,8),amber,finish).position.set(16*side,2.9,0)
 return (route,s,t,pixels)=>{
  world.visible=!!route
  if(!route)return false
  const range=route.tunnels.find(([a,b])=>s>=a-140&&s<=b+22)
  tunnelAt(range)
  const live=route.hazards.filter(h=>h.s>s-9&&h.s<s+83)
  hazards.forEach(({ball,warning},i)=>{
   const h=live[i]
   ball.visible=warning.visible=!!h
   if(!h)return
   const x=hazardX(h,t,center),time=Math.max(0,h.t-t)
   const drop=h.fall?Math.max(0,10-4.9*Math.pow(Math.max(0,1.43-time),2)):0
   ball.position.set(x,ground(x,h.s)+h.radius+drop,-h.s)
   ball.scale.setScalar(h.radius);ball.rotation.z=-h.dir*t*5
   warning.position.set(x,ground(x,h.s)+.12,-h.s);warning.scale.setScalar(1.2+.14*Math.sin(t*10))
  })
  cloud.visible=bank.visible=t>93
  if(bank.visible){
   cloud.material.uniforms.scale.value=pixels
   for(let j=0;j<180;j++){
    const side=j%2?1:-1,u=(j*13.81+t*8)%62,z=s+u-5
    const r=1.3+.8*Math.sin(j*7+t),x=center(z)+side*(safeWidth(t,route.l)+r+Math.abs(3*Math.sin(j*41+t*.77)))
    dummy.position.set(x,ground(x,z)+r*(.5+.45*Math.sin(j+t*4)),-z)
    const surge=Math.min(1,(t-93)/5)
    xyz.set([x-side*.8,dummy.position.y+r*1.3+Math.sin(t*2+j),-z],3*j)
    radii[j]=4+r*2;opacity[j]=.52*surge*Math.min(1,(u+1)/6,(62-u)/7)
    dummy.rotation.set(t*1.7,j,t*side);dummy.scale.set(r,r,r);dummy.updateMatrix();bank.setMatrixAt(j,dummy.matrix)
   }
   bank.instanceMatrix.needsUpdate=true;for(const a of Object.values(haze.attributes))a.needsUpdate=true
  }
  finish.visible=s>route.end-135;finish.position.set(center(route.end),ground(center(route.end),route.end),-route.end)
  return range&&s>=range[0]&&s<=range[1]
 }
}
