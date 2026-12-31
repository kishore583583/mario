import {onDeck,hole} from "./crossings.js?v=59"
import * as T from '../animal-run/vendor/three.module.min.js'
// One batch per view. World indices keep the two riders in the same wind field.
export function autumn(parent,X,Y,w){
 const shape=new T.Shape()
 shape.moveTo(0,-.66)
 for(const [x,y] of [[.04,-.4],[.43,-.32],[.34,-.16],[.6,.11],[.29,.1],[.25,.38],[.13,.29],[0,.67],[-.13,.29],[-.25,.38],[-.29,.1],[-.6,.11],[-.34,-.16],[-.43,-.32],[-.04,-.4],[0,-.66]])shape.lineTo(x,y)
 const mesh=new T.InstancedMesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),2600)
 mesh.frustumCulled=false;parent.add(mesh)
 const obj=new T.Object3D(),colors=[0xff9d13,0xde3412,0xffcf40,0xfd671d,0xb23210].map(c=>new T.Color(c))
 const hash=i=>{let v=Math.sin(i*41.7271+.87)*6739.23;return v-Math.floor(v)}
 return (p,t,players)=>{
 let k=0
 for(let row=Math.floor(p.s)-6;row<p.s+42;row++)for(let j=0;j<52;j++){
 const id=row*59+j,phase=hash(id)*6.28,air=j<11
 let s=row+hash(id+64),x=(hash(id+80)-.5)*w*2.7,h=.044,rz=phase,rx=-Math.PI/2+Math.atan((Y(s+1)-Y(s-1))*.5)
 if(air){
  const fall=hash(id+3)-t*(.136+.085*hash(id+5))
  h+=7.6*(fall-Math.floor(fall))
  x+=Math.sin(phase+t*1.4)*1.48+1.2*Math.sin(t*.6+row*.08)
  s+=.55*Math.cos(phase+t);rx+=t*3+phase;rz+=t*2
 }else{
  if(j<40)x=Math.sign(x)*(w-1.46+hash(id+4)*1.76)
  if(j>=48)x*=.32
  if(hole(s)*x>.35)continue
  if(onDeck(s)&&(Math.abs(x)>w||j%4!==0))continue
  h+=hash(id+60)*.035
  for(const q of players){
   const lag=q.s-s,dx=x-q.x
   if(lag<0||lag>5||Math.abs(dx)>1.4||q.air)continue
   const f=Math.sin(Math.PI*lag/5)*(1-Math.abs(dx)/1.4)
   h+=f*(1.24+q.slip);x+=Math.sign(dx)*f;rx+=f*5;rz+=f*3
  }
 }
 obj.position.set(X(s)+x,Y(s)+h,-s)
 obj.rotation.set(rx,(air?.46:.05)*Math.sin(phase+t),rz)
 const fade=air?Math.min(1,Math.max(0,(s-p.s+3.9)/3.8)):1
 obj.scale.setScalar(fade*((air?.12:.105)+.155*hash(id+6)));obj.updateMatrix()
 mesh.setMatrixAt(k,obj.matrix);mesh.setColorAt(k++,colors[Math.floor(hash(id+30)*5)])
 }
 mesh.count=k;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
 }
}
