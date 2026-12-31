export const routes=['Maple Sound','Harbor Run'],lengths=[1450,1860]
export const bend=s=>5*Math.sin(s*.031)+2.6*Math.sin(.054*s)
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function race(n,level){
 const end=lengths[level],boats=[],items=[]
 for(let i=0;i<5;i++){
  const ai=i>=n
  boats.push({i,ai,s:ai?5+i*5:0,x:ai?[-5,5,-2,2,0][i]:n===1?0:i?2:-2,v:0,dx:0,boost:0,charge:1,flash:0,air:0,vy:0,place:0,score:0,hits:0,fx:0,notice:''})
 }
 for(let j=0,s=47;s<end-25;s+=level?34:39,j++){
  const lane=[0,-4,3,5,-1,-5,2][j%7]
  items.push({s,x:lane,type:j%5===2?'ramp':'turbo',used:0})
  items.push({s:s+13,x:lane>0?-3:3,type:'rock',used:0})
  if(level&&j%3===1)items.push({s:s+13,x:lane>0?6:-6,type:'rock',used:0})
 }
 return {n,level,end,boats,items,t:0,finished:0}
}
export function step(r,controls,dt){
 r.t+=dt
 const humans=r.boats.slice(0,r.n),lead=Math.max(...humans.map(b=>b.s))
 for(const b of r.boats){
  if(b.place)continue
  const c=controls[b.i]||{},cpu=b.ai
  b.flash=Math.max(0,b.flash-dt);b.boost=Math.max(0,b.boost-dt)
  b.charge=Math.min(1,b.charge+dt*.16)
  if(!cpu&&c.boost&&b.charge>=.99){b.charge=0;b.boost=1.8}
  const aim=cpu?clamp((Math.sin(b.s*.031+b.i*7)*4.9-b.x)*.64,-1,1):c.steer||0
  b.dx+=(aim*10.9-b.dx)*(1-Math.exp(-dt*6))
  b.x+=b.dx*dt
  const limit=7.4
  if(Math.abs(b.x)>limit){b.x=Math.sign(b.x)*limit;b.dx*=-.38;b.v*=Math.pow(.35,dt)}
  const base=cpu?23.8+b.i*.78+r.level*3+Math.sin(r.t+b.i)*1.9:26+r.level*3
  b.v+=((c.brake?14:base+(b.boost>0?11:0))-b.v)*(1-Math.exp(-dt*1.45))
  if(!cpu&&lead-b.s>6)b.v=Math.min(41,b.v+dt*clamp((lead-b.s-6)*9,0,95))
  b.vy-=15*dt;b.air=Math.max(0,b.air+dt*b.vy)
  if(!b.air)b.vy=0
  b.s=Math.min(r.end,b.s+dt*b.v)
  if(!cpu&&r.n===2)b.s=Math.max(b.s,lead-13)
  if(!cpu)for(const o of r.items){
   if(o.used&(1<<b.i)||Math.abs(o.s-b.s)>1.15||Math.abs(o.x-b.x)>(o.type==='rock'?1.65:2.05)||b.air>.6)continue
   o.used|=1<<b.i;b.fx++;b.flash=.82
   if(o.type==='rock'){b.v*=.42;b.hits++;b.boost=0;b.notice='Rock hit'}
   else{
    b.score++;b.boost=Math.max(b.boost,1.48);b.charge=Math.min(1,b.charge+.16)
    if(o.type==='ramp'){b.vy=8.3;b.notice='Big air!'}else b.notice='Turbo!'
   }
  }
  if(b.s>=r.end){b.place=++r.finished;b.finish=r.t}
 }
 for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
  const a=r.boats[i],b=r.boats[j]
  if(a.place||b.place||Math.abs(a.s-b.s)>3.6||Math.abs(a.air-b.air)>1.1)continue
  const gap=b.x-a.x
  if(Math.abs(gap)<2.05){
   const push=(gap<0?-1:1)*(2.05-Math.abs(gap))*.5
   a.x=clamp(a.x-push,-7.4,7.4);b.x=clamp(b.x+push,-7.4,7.4)
  }
 }
}
export function rank(r,b){return b.place||1+r.boats.filter(q=>q.s>b.s).length}
