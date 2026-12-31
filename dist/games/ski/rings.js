import * as T from '../animal-run/vendor/three.module.min.js'
export function course(scene,ground){
 const gold=new T.MeshStandardMaterial({color:0xffa316,emissive:0xff6800,emissiveIntensity:.57,metalness:.36,roughness:.3})
 const mint=new T.MeshStandardMaterial({color:0x16eada,emissive:0x008fbf,emissiveIntensity:.94,metalness:.22,roughness:.34})
 const rim=new T.MeshStandardMaterial({color:0xfff8ce,emissive:0xffdd94,emissiveIntensity:1.4})
 const hoop=new T.TorusGeometry(1.93,.103,10,60),line=new T.TorusGeometry(1.82,.025,6,60)
 const wedge=new T.BoxGeometry(3.8,.14,5.1),stripe=new T.BoxGeometry(.14,.16,5.1)
 const snow=new T.MeshStandardMaterial({color:0x94cbef,roughness:.63})
 const objects=Array.from({length:10},()=>{
  const ring=new T.Mesh(hoop,gold),deck=new T.Mesh(wedge,snow)
  ring.add(new T.Mesh(line,rim));scene.add(ring,deck)
  for(const side of [-1,1]){
   const rail=new T.Mesh(stripe,mint);rail.position.x=side*1.8;deck.add(rail)
   for(let j=0;j<3;j++){
    const bar=new T.Mesh(new T.BoxGeometry(1.25,.04,.19),mint)
    bar.rotation.y=-side*.43;bar.position.set(side*.54,.085,j*1.14-1.14);deck.add(bar)
   }
  }
  return {ring,deck}
 })
 return (gates,s)=>objects.forEach(({ring,deck},i)=>{
  const g=gates[i]
  ring.visible=!!g&&g.s>=s-.6;deck.visible=!!g?.ramp&&g.s>=s+4
  if(!g)return
  ring.material=g.ramp?mint:gold
  ring.position.set(g.x,ground(g.x,g.s)+(g.ramp?3.62:1.37),-g.s)
  if(deck.visible){
   const low=ground(g.x,g.s-13),high=ground(g.x,g.s-8)+.9
   deck.position.set(g.x,(low+high)*.5-.035,-g.s+10.5)
   deck.rotation.x=Math.atan2(high-low,5)
  }
 })
}
