// Original short sprays, serialized to the Effekseer SKFE v1 sprite format.
// Generate directly from the trail palette so there are no external effect assets.
export function burst(snow){
 const buf=new ArrayBuffer(1024),v=new DataView(buf)
 let offset=0
 function ints(...a){for(const i of a){v.setInt32(offset,i,true);offset+=4}}
 function floats(...a){for(const i of a){v.setFloat32(offset,i,true);offset+=4}}
 ints(0x45464b53,1,0,0,-1,2) // SKFE, textures, sounds, root and two children
 for(let j=0;j<2;j++){
  ints(2,44,j?16:25,2,2,2,1,0,0,32,15)
  floats(.09,0)
  ints(1,72) // random launch point, velocity and acceleration, units per frame
  floats(.28,.1,.08,-.28,.03,-.08, .087,.079,.052,-.087,.026,-.011, 0,-.0028,0,0,-.0039,0)
  ints(0,0,2147483646,0,12)
  const size=j?.043:.021
  floats(size,size*.71,size)
  ints(0,0,0,0,0,0,0,0)
  ints(2,0,1,0,0,snow?(j?0xcafff8ef:0xeaffffff):(j?0xe025417a:0xde73bfff),0,0,-1,0,0)
 }
 return buf.slice(0,offset)
}
export function trailFX(renderer,snow){
 let ctx,fx,ttl=0,enabled=false
 const status=val=>renderer.domElement.dataset.effects=val
 function fallback(){enabled=false;status('native')}
 const file=name=>new URL(name,import.meta.url).href
 status('loading')
 const script=document.createElement('script')
 script.src=file('effekseer.min.js')
 script.onerror=fallback
 script.onload=()=>{
 try{window.effekseer.initRuntime(file('effekseer.wasm'),()=>{
  try{
   ctx=window.effekseer.createContext()
   ctx.init(renderer.getContext(),{instanceMaxCount:600,squareMaxCount:600})
   fx=ctx.loadEffect(burst(snow),1,()=>{enabled=true;status('effekseer')},fallback)
  }catch{fallback()}
 },fallback)}catch{fallback()}
 }
 document.head.append(script)
 return {
  emit(x,y,z,k=1){
   if(!enabled)return
   try{const h=ctx.play(fx,x,y,z);h?.setScale(k,k,k);ttl=.74;status('burst')}catch{fallback()}
  },
  step(dt){if(enabled&&ttl>0&&dt>0)try{ctx.update(dt*60);ttl-=dt;if(ttl<=0)status('effekseer')}catch{fallback()}},
  draw(cam){
   if(!enabled||ttl<=0)return
   try{ctx.setProjectionMatrix(cam.projectionMatrix.elements);ctx.setCameraMatrix(cam.matrixWorldInverse.elements);ctx.draw()}catch{fallback()}
  },
  reset(){ttl=0;if(enabled)ctx.stopAll()}
 }
}
