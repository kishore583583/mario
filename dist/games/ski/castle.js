import * as T from '../animal-run/vendor/three.module.min.js'
import {metres} from './tour.js'

// The gateway is wide enough to clear both skiers, even when landing a flip.
export function castle(scene,ground,center){
 const group=new T.Group();scene.add(group)
 const stone=new T.MeshStandardMaterial({color:0x617499,roughness:.92})
 const slate=new T.MeshStandardMaterial({color:0x142e51,metalness:.19,roughness:.51})
 const snow=new T.MeshStandardMaterial({color:0xcfe8ff,roughness:.75})
 const light=new T.MeshBasicMaterial({color:new T.Color(3.7,1.36,.26)})
 const brass=new T.MeshStandardMaterial({color:0xe88026,metalness:.32,emissive:0x762403})
 const meshes=new Map(),box=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,20),roof=new T.ConeGeometry(1,1,12)
 const obj=new T.Object3D()
 function put(geo,mat,x,y,z,w,h,d,angle=0){
  const key=geo.id+'-'+mat.id
  if(!meshes.has(key))meshes.set(key,{geo,mat,matrices:[]})
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,angle,0);obj.updateMatrix()
  meshes.get(key).matrices.push(obj.matrix.clone())
 }
 function tower(x,z,r,h){
  const bottom=x===0?10:-5;put(round,stone,x,(h+bottom)/2,z,r,h-bottom,r)
  for(const y of [Math.max(h*.44,bottom+1),h-1,h])put(round,y===h?snow:slate,x,y,z,r*1.1,.38,r*1.1)
  put(roof,slate,x,h+1.38*r,z,1.31*r,2.8*r,1.31*r)
  put(roof,snow,x,h+1.85*r,z,.86*r,2*r,.86*r)
  put(round,brass,x,h+2.95*r,z,.09,2,.09)
  put(box,brass,x+.9,h+2.95*r+.65,z,1.8,.8,.075)
  for(let a=-1.4;a<1.5;a+=.55)for(const y of [h-3,h-6.5,h-10]){
   const dx=Math.sin(a),dz=Math.cos(a)
   put(box,slate,x+r*dx,y,z+r*dz,.79,2.25,.2,a)
   put(box,light,x+(r+.1)*dx,y,z+(r+.1)*dz,.43,1.8,.16,a)
  }
 }
 for(const side of [-1,1]){
  tower(side*17,0,3.1,17);tower(side*24,-6,4.4,24);tower(side*32,-3,2.8,14)
  put(box,stone,side*25,5,-2,16,16,3)
  put(box,snow,side*25,13,-2,16,.55,3.4)
  for(let j=0;j<7;j++){
   const x=side*(1+j*2)
   put(box,stone,x,12.1,0,1.13,1.65,2.4);put(box,snow,x,13,0,1.2,.25,2.5)
   put(box,light,x,10,1.28,.48,1.16,.1)
  }
 }
 put(box,stone,0,10.2,0,30,2.5,2.5);put(box,snow,0,11.52,0,30,.25,2.7)
 put(box,brass,0,8.91,0,30,.19,2.7)
 tower(0,-1,2.4,20)
 for(const {geo,mat,matrices} of meshes.values()){
  const batch=new T.InstancedMesh(geo,mat,matrices.length)
  matrices.forEach((m,i)=>{
   batch.setMatrixAt(i,m)
  })
  group.add(batch)
 }
 const gates=[7,36,56,88,119].map(t=>metres(t,1))
 return (route,s)=>{
  const z=route?.l===1?gates.find(a=>a>s-24&&a<s+195):undefined
  group.visible=z!==undefined
  if(group.visible)group.position.set(center(z),ground(center(z),z),-z)
 }
}
