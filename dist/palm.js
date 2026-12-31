export const clamp=x=>Math.max(0,Math.min(1,x))
// Keep the same mirrored hand through brief misses, even if inference reorders detections.
export function owner(hands,prev,t){
 if(prev&&t-prev.t<720){
  const dist=p=>Math.hypot(p.x-prev.x,p.y-prev.y)
  const near=[...hands].sort((a,b)=>dist(a)-dist(b))[0]
  return near&&dist(near)<.24?near:null
 }
 return [...hands].sort((a,b)=>a.x-b.x)[0]
}
export function aim(s,target,p,t){
 const reset=()=>Object.assign(s,{target,start:t,x:p.x,y:p.y,armed:false,fist:0})
 if(!target||target!==s.target||t-s.last>240||Math.hypot(p.x-s.x,p.y-s.y)>.047)reset()
 s.last=t
 if(!target)s.lock=null
 if(!target||t<s.until||s.lock===target)return 0
 s.lock=null
 if(!p.closed){s.armed=true;s.fist=0}
 else if(s.armed&&!s.fist)s.fist=t
 const progress=Math.max((t-s.start)/1250,s.fist?(t-s.fist)/185:0)
 if(progress>=1){s.until=t+640;s.lock=target;reset();return 1}
 return clamp(progress)
}
