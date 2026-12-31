import * as T from '../animal-run/vendor/three.module.min.js'
import {coinLane} from './crossings.js?v=59'
export function coinField(parent,X,Y){
 const disc=new T.CylinderGeometry(.38,.38,.105,32).rotateX(Math.PI/2)
 const rim=new T.TorusGeometry(.345,.041,8,30)
 const stamp=new T.OctahedronGeometry(.175)
 const gold=new T.MeshStandardMaterial({color:0xffaa0c,emissive:0xad5103,roughness:.28,metalness:.25})
 const shine=new T.MeshBasicMaterial({color:0xfff49a,toneMapped:false})
 const row=Array.from({length:11},()=>{
  const group=new T.Group()
  group.add(new T.Mesh(disc,gold),new T.Mesh(rim,shine))
  for(const side of [-1,1]){
   const gem=new T.Mesh(stamp,shine);gem.position.z=side*.07;gem.scale.set(.73,1.28,.28);group.add(gem)
  }
  parent.add(group);return group
 })
 return (p,t,length)=>{
  row.forEach((m,i)=>{
   const s=p.coinAt+8*i
   m.visible=s<length
   m.position.set(X(s)+coinLane(s),Y(s)+1.12+.12*Math.sin(t*3+s),-s)
   m.rotation.y=Math.sin(t*3.6+s*.17)*1.21
  })
 }
}

// A short struck-metal transient with inharmonic overtones and no samples.
let context,enabled=true
export function enableAudio(active=true){
 enabled=active
 if(!active)return
 try{
  context??=new (window.AudioContext||window.webkitAudioContext)()
  context.resume().catch(()=>{})
 }catch{}
}
export function chime(i,n){
 if(!enabled||!context||context.state!=='running')return
 const t=context.currentTime
 let out=context.destination
 if(n===2&&context.createStereoPanner){
  const pan=context.createStereoPanner();pan.pan.value=i?.54:-.54;pan.connect(out);out=pan
 }
 for(const [freq,amp,decay] of [[1230,.071,.23],[1976,.026,.16],[3233,.012,.078]]){
  const osc=context.createOscillator(),gain=context.createGain()
  osc.frequency.value=freq*(i?1.13:1)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(amp,t+.006)
  gain.gain.exponentialRampToValueAtTime(.00005,t+decay)
  osc.connect(gain);gain.connect(out);osc.start(t);osc.stop(t+decay+.005)
 }
}
export function pickup(p,n){
 chime(p.i,n)
 const badge=p.badge
 badge.textContent='⬤ '+p.coins
 badge.animate?.([{transform:'scale(1.23)',color:'#fff'},{transform:'scale(1)',color:'#ffd95b'}],{duration:260})
 const pop=document.createElement('span')
 pop.className='pickup';pop.textContent='+25'
 badge.closest('aside').append(pop)
 for(let i=0;i<12;i++){
  const spark=document.createElement('i'),a=i*Math.PI/6
  spark.style.setProperty('--x',Math.cos(a)*(42+i%2*22)+'px')
  spark.style.setProperty('--y',Math.sin(a)*(42+i%2*22)+'px')
  pop.append(spark)
 }
 setTimeout(()=>pop.remove(),540)
}
