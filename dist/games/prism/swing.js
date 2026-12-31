// Coordinates are normalized to the viewport. Physics uses the shorter edge as one unit.
const limit=(x,v)=>Math.max(-v,Math.min(v,x))
export function sword(i,n){
 const x=n===1?.5:i?.74:.26,goal={x,y:.45}
 return {i,goal,tip:goal,angle:i?-.29:.29,omega:0,vx:0,vy:0,wrist:0,
  speed:0,trail:[],path:[],live:false,seen:0,pointer:null,lunge:0,cool:0,kick:0}
}
export function wrist(b,p,t){
 const dt=(t-(b.sample||0))/1000
 b.sample=t
 if(!Number.isFinite(p.span)||!Number.isFinite(p.tilt))return
 if(!b.span||dt>.34)b.span=p.span
 b.wrist+=.42*(limit(p.tilt,1.2)-b.wrist)
 if(p.span>b.span*1.23&&!b.cool&&!p.closed)thrust(b)
 b.span+=(p.span-b.span)*Math.min(1,dt*3)
}
export function thrust(b){
 if(b.cool)return
 b.lunge=.27;b.cool=.42
}
export function advance(b,dt,w,h,t){
 const m=Math.min(w,h),sx=w/m,sy=h/m,side=b.i?-1:1
 const rest=side*.29+b.wrist*.74
 if(b.sx!==sx||b.sy!==sy){
  b.sx=sx;b.sy=sy;b.angle=rest
  b.x=b.goal.x*sx-.35*Math.sin(rest);b.y=b.goal.y*sy+.35*Math.cos(rest)
  b.base={x:b.x/sx,y:b.y/sy};b.tip={...b.goal};b.trail=[]
 }
 b.old=b.tip;b.path=[{a:b.base,b:b.tip}]
 const steps=Math.max(1,Math.ceil(dt*144)),d=dt/steps
 for(let j=0;j<steps;j++){
  b.cool=Math.max(0,b.cool-d);b.lunge=Math.max(0,b.lunge-d)
  const reach=Math.sin(Math.PI*b.lunge/.27)
  const x=b.goal.x*sx-.34*Math.sin(rest),y=b.goal.y*sy+.34*Math.cos(rest)
  // Damped grip spring. The separate rotational spring winds up on acceleration,
  // then carries the blade beyond the wrist when the grip decelerates.
  const ax=limit((x-b.x)*1150-b.vx*55,135),ay=limit((y-b.y)*1150-b.vy*55,135)
  b.vx=limit(b.vx+d*ax,5);b.vy=limit(b.vy+d*ay,5)
  b.x+=d*b.vx;b.y+=d*b.vy
  const torque=ax*Math.cos(b.angle)+ay*Math.sin(b.angle)
  const sweep=limit(b.vx*.26+side*b.vy*.18,.98)
  b.omega+=d*(196*(rest+sweep-b.angle)-16*b.omega-2.45*torque)
  b.angle=limit(b.angle+d*limit(b.omega,16),1.65)
  b.kick*=Math.exp(-19*d)
  const angle=b.angle*(1-reach*.86)+rest*reach*.86
  const len=.418-.124*reach
  const gx=b.x+(b.goal.x*sx-b.x-Math.sin(angle)*len)*reach,gy=b.y+(b.goal.y*sy-b.y+Math.cos(angle)*len)*reach+b.kick
  b.base={x:gx/sx,y:gy/sy}
  b.tip={x:(gx+Math.sin(angle)*len)/sx,y:(gy-Math.cos(angle)*len)/sy}
  b.path.push({a:b.base,b:b.tip})
 }
 const dx=(b.tip.x-b.old.x)*sx,dy=(b.tip.y-b.old.y)*sy
 b.speed=Math.hypot(dx,dy)/Math.max(.001,dt)
 b.pierce=b.lunge>.055
 b.live=b.pierce||b.lunge===0&&t-b.seen<340&&b.speed>.33
}
