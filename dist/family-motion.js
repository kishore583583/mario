// Match known players before assigning newcomers. Never fill an empty seat
// from a disputed observation while an existing player is unaccounted for.
export function teamPairs(slots,ds,t,match){
 const pairs=slots.map(()=>-1),margins=slots.map(()=>0)
 const ids=slots.map((_,i)=>i).filter(i=>slots[i].registered)
 if(ids.length){
  const old=match(ids.map(i=>slots[i]),ds,t)
  ids.forEach((i,k)=>{pairs[i]=old.pairs[k];margins[i]=old.margins[k]})
  if(old.pairs.includes(-1))return {pairs,margins}
 }
 const free=ds.map((_,i)=>i).filter(i=>!pairs.includes(i)).sort((i,j)=>ds[i].x-ds[j].x)
 slots.forEach((s,i)=>{
  if(!s.registered&&free.length){pairs[i]=free.shift();margins[i]=1}
 })
 return {pairs,margins}
}

// Measure a quick rise above standing height in torso lengths. Hands and
// feet can leave the frame. A landing re-arms the next jump.
export function naturalHop(s,d,t){
 const l=d.l||[]
 if(![11,12,23,24].every(i=>Number.isFinite(l[i]?.y)&&(l[i].visibility??1)>=.3))return false
 const y=(l[11].y+l[12].y)/2,h=(l[23].y+l[24].y)/2,u=h-y
 if(u<.055)return false
 let b=s.hop
 if(!b||t-b.t>360||Math.abs(u/b.u-1)>.18){
  s.hop={y,h,u,t,samples:[[t,y,h]],air:false}
  return false
 }
 b.t=t
 b.samples=b.samples.filter(([at])=>t-at<=220)
 const threshold=Math.max(.008,.085*b.u)
 const rise=Math.min(b.y-y,b.h-h)
 if(rise<.035*b.u)b.air=false
 const hop=!b.air&&rise>=threshold&&b.samples.some(([at,a,c])=>t>at&&Math.min(a-y,c-h)>.8*threshold)
 b.samples.push([t,y,h])
 if(hop)b.air=true
 if(!b.air&&Math.abs(rise)<.12*b.u){
  b.y+=.055*(y-b.y);b.h+=.055*(h-b.h);b.u+=.055*(u-b.u)
 }
 return hop
}
