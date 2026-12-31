export const stages=['Pine Ridge','Castle Snow','Avalanche Peak']
export const limit=120
export const metres=(t,l)=>(12+l)*t+(3+l*.25)*t*t/240
export function schedule(l){
 const at=t=>metres(t,l)
 const tunnels=[[22,30],[69,77],...(l?[ [44,49+l] ]:[])].map(([a,b])=>[at(a),at(b)])
 const drops=[13,34,60,84,...(l?[40,93]:[]),...(l===2?[17,65,101]:[])].map(at)
 const hazards=[]
 for(let j=0,t=9;t<118;j++,t+=(t>97?3.5:6.2)-.48*l){
  if(drops.some(s=>Math.abs(s-at(t))<22)||tunnels.some(([a,b])=>at(t)>a-10&&at(t)<b+10))continue
  const dir=j%2?1:-1,offset=3.4*Math.sin(7.4*j+l)
  hazards.push({t,s:at(t),dir,offset,fall:j%3===1&&t<97,radius:t>97?.88:.65})
 }
 return {l,tunnels,drops,hazards,end:at(limit)}
}
export function surface(s,route){
 if(!route)return 0
 let h=(.88+.17*route.l)*Math.sin(s*.057)*Math.sin(s*.014)+.39*Math.sin(s*.084)
 for(const lip of route.drops){
  const d=s-lip
  if(d>=-17&&d<0)h+=1.65*(.5+.5*Math.cos(d*Math.PI/17))
  if(d>=0&&d<10)h+=1.65*(.5+.5*Math.cos(d*Math.PI/10))
 }
 return h
}
export function cue(route,t){
 const s=metres(t,route.l)
 if(t>=117)return 'Finish straight'
 const hazard=route.hazards.find(h=>h.t>t&&h.t-t<2.2)
 if(hazard)return hazard.fall?'Snow drop · steer clear':'Snowball · jump or dodge'
 if(route.drops.some(l=>l>s&&l-s<25))return 'Crest · tuck to flip'
 if(route.tunnels.some(([a,b])=>s>a-28&&s<b))return 'Ice tunnel'
 if(t>=96)return 'Avalanche · stay inside'
 return stages[route.l]
}
export function hazardX(h,t,center){
 const dt=t-h.t
 return center(h.s)+h.offset+h.dir*(h.fall?Math.max(0,dt)*2:dt*4.9)
}
export function resolve(p,route,s,prev,t,center){
 for(const h of route.hazards){
  if(prev>=h.s||s<h.s)continue
  const dx=Math.abs(p.x-hazardX(h,h.t,center))
  if(dx>h.radius+.39)continue
  const clear=p.lift>=h.radius*1.45
  p.points=Math.max(0,p.points+(clear?125:-50))
  p.bonus=clear?'Dodge +125':'Bump −50';p.until=t+1
  if(!clear){p.bumps++;p.turnV=h.dir*2}
 }
 if(t>96&&Math.abs(p.x-center(s))>safeWidth(t,route.l)&&t>=p.safeAt){
  p.safeAt=t+2;p.bumps++;p.points=Math.max(0,p.points-50);p.bonus='Powder −50';p.until=t+1
 }
}
export function safeWidth(t,l){return 13-Math.min(1,Math.max(0,(t-96)/18))*(5.5+l)}
export function advance(t,elapsed,active){return active?Math.min(limit,t+Math.max(0,elapsed)):t}
