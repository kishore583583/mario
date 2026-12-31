// Original short sprays, serialized to the Effekseer SKFE v1 sprite format.
// Generate directly from the trail palette so there are no external effect assets.
export function burst(ice){
 const buf=new ArrayBuffer(1024),v=new DataView(buf)
 let offset=0
 function ints(...a){for(const i of a){v.setInt32(offset,i,true);offset+=4}}
 function floats(...a){for(const i of a){v.setFloat32(offset,i,true);offset+=4}}
 ints(0x45464b53,1,0,0,-1,2) // SKFE, textures, sounds, root and two children
 for(let j=0;j<2;j++){
  ints(2,44,j?24:32,2,2,2,1,0,0,32,15)
  floats(.09,0)
  ints(1,72) // random launch point, velocity and acceleration, units per frame
  floats(.28,.1,.08,-.28,.03,-.08, .12,.135,.095,-.12,-.05,-.095, 0,-.0028,0,0,-.0039,0)
  ints(0,0,2147483646,0,12)
  const size=j?.078:.033
  floats(size,size*1.6,size)
  ints(0,0,0,0,0,0,0,0)
  ints(2,0,2,0,0,ice?(j?0xdfffad1c:0xfaffffff):(j?0xdf116bff:0xee83edff),0,0,-1,0,0)
 }
 return buf.slice(0,offset)
}
export function surgeFX(renderer){
 let ctx,fx=[],ttl=0,enabled=false,active=[],loaded=0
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
   for(let i=0;i<2;i++)fx.push(ctx.loadEffect(burst(i),1,()=>{if(++loaded===2){enabled=true;status('effekseer')}},fallback))
  }catch{fallback()}
 },fallback)}catch{fallback()}
 }
 document.head.append(script)
 return {
  emit(x,y,z,i,ice){
   if(!enabled)return
   try{const h=ctx.play(fx[ice?1:0],x,y,z);if(h)active.push({h,i,time:0});ttl=.74;status('burst')}catch{fallback()}
  },
  step(dt){if(enabled&&ttl>0&&dt>0)try{ctx.update(dt*60);active=active.filter(q=>(q.time+=dt)<.64);ttl-=dt;if(ttl<=0)status('effekseer')}catch{fallback()}},
  draw(cam){
   if(!enabled||ttl<=0)return
   try{for(const q of active)q.h.setShown(true);ctx.setProjectionMatrix(cam.projectionMatrix.elements);ctx.setCameraMatrix(cam.matrixWorldInverse.elements);ctx.draw()}catch{fallback()}
  },
  reset(){active=[];ttl=0;if(enabled)ctx.stopAll()}
 }
}
