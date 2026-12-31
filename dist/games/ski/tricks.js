// Course events use downhill metres so distance crossings work even on slow frames.
export function gatesAt(distance,players,center){
 const gates=[]
 const first=Math.max(0,Math.floor((distance-38)/32))
 for(let j=first;j<first+5;j++){
  const s=32+j*32, ramp=j%3===1
  const x=j===0?center(10):center(s)+3.25*Math.sin(j*1.64)
  for(let i=0;i<players;i++)gates.push({s,x:x+(players===1?0:i?2.35:-2.35),ramp})
 }
 return gates
}
export function resetTricks(p){
 Object.assign(p,{points:0,ringCount:0,flip:false,airTime:0,duration:0,launch:0,rise:0,bonus:'',until:0,tuck:0,prime:0})
}
function award(p,t,value,name){
 p.points+=value;p.bonus=name+' +'+value;p.until=t+1.05
}
export function takeoff(p,v,flip=false,rise=0){
 p.airTime=0;p.launch=v;p.rise=rise;p.duration=(v+Math.sqrt(v*v+28*rise))/14
 p.flip=flip;p.vy=v
}
export function trickStep(p,gates,s,ds,dt,t){
 let rampHeight=0
 for(const g of gates){
  const dx=Math.abs(p.x-g.x)
  if(dx>1.88)continue
  const lip=g.s-8
  if(g.ramp&&s>=lip-5&&s<lip)rampHeight=(s-lip+5)*.18
  if(g.ramp&&s-ds<lip&&s>=lip&&!p.duration)takeoff(p,8.3,p.prime>t||p.tuck>.2,.9)
  if(s-ds<g.s&&s>=g.s&&Math.hypot(dx,p.lift+.94-(g.ramp?3.62:1.37))<1.94){
   p.ringCount++
   award(p,t,g.ramp?200:p.tuck>.3?150:100,g.ramp?'Sky ring':p.tuck>.3?'Tuck':'Ring')
  }
 }
 let angle=0,land=false
 if(p.duration){
  p.airTime+=dt
  const u=Math.min(1,p.airTime/p.duration)
  p.lift=Math.max(0,p.rise+p.launch*p.airTime-7*p.airTime*p.airTime)
  p.vy=p.launch-14*p.airTime
  if(p.flip){
   const f=Math.max(0,Math.min(1,(u-.16)/.72))
   angle=2*Math.PI*f*f*(3-2*f)
  }
  if(u>=1){
   if(p.flip)award(p,t,300,'Flip')
   p.lift=p.vy=p.duration=0;p.flip=false;land=true;angle=0
  }
 }else p.lift=rampHeight
 return {angle,land}
}
