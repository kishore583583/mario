export function match(n,world){
 return {n,world,clock:0,sent:0,next:.7,life:6,streak:0,points:[0,0],bots:[],total:30+(n-1)*12,over:false}
}
export function distance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)
}
export function tick(r,dt,blades,effect){
 if(r.over)return
 r.clock+=dt
 if(r.sent<r.total&&r.clock>=r.next){
  const i=r.sent++,wave=Math.floor(i*3/r.total),side=i%2
  r.bots.push({i,u:0,speed:1/(3.6-.42*wave-.22*r.world),x:(r.n===2?side*.5+.12:.16)+(r.n===2?.26:.68)*((i*37+13)%71/71),y:.25+.49*((i*13+3)%23/23),heavy:wave>0&&i%5===4,hurt:0})
  r.next=r.clock+(1.48-.18*wave)/(r.n===2?1.43:1)+(r.sent%(r.total/3)===0?2:0)
 }
 for(const b of r.bots){
  b.u+=dt*b.speed;b.hurt-=dt
  const f=b.u*b.u
  b.p={x:.5+(b.x-.5)*f+.055*Math.sin(b.i+b.u*8)*b.u,y:.46+(b.y-.46)*f+.048*Math.cos(b.u*9+b.i)*b.u}
  b.size=.012+.106*f
  if(b.u>.53&&b.hurt<=0){
   const contact=blades.map((s,i)=>strike(s,b,i)).filter(Boolean).sort((a,b)=>a.dist-b.dist||b.force-a.force)[0]
   if(contact){
    const {i}=contact
    b.cut=contact
    if(b.heavy){b.heavy=false;b.hurt=.24;effect(b,'shield',i)}
    else{b.dead=true;r.points[i]+=100+10*Math.min(10,r.streak++);effect(b,'hit',i)}
   }
  }
  if(!b.dead&&b.u>1.1){b.dead=true;r.streak=0;r.life=Math.max(0,r.life-1);effect(b,'miss')}
 }
 r.bots=r.bots.filter(b=>!b.dead)
 r.over=!r.life||r.sent===r.total&&!r.bots.length
}
// Sweep the entire cutting edge, ignoring the grip. Substeps cover low frame rates.
export function strike(s,b,i){
 if(!s.live)return
 const scale=p=>({x:p.x*(s.sx||1),y:p.y*(s.sy||1)})
 const path=s.path||[{a:s.base,b:s.old},{a:s.base,b:s.tip}]
 const center=scale(b.p)
 let dist=Infinity,angle=0
 for(let j=1;j<path.length;j++){
  const a=scale(path[j].a),tip=scale(path[j].b),old=scale(path[j-1].b)
  const grip={x:a.x+.16*(tip.x-a.x),y:a.y+.16*(tip.y-a.y)}
  const d=s.pierce?distance(center,tip,old):Math.min(distance(center,tip,old),distance(center,grip,tip))
  if(d<dist){dist=d;angle=Math.atan2(tip.y-old.y,tip.x-old.x)}
 }
 if(dist<=b.size+.016)return {i,dist,angle,force:Math.min(1,(s.speed||1)/3),pierce:!!s.pierce}
}
