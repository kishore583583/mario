export const tracks=['Moonlit Ruins','Ember Falls','Sky Citadel','Lantern Lane'], lengths=[324,396,468,540]
export const path=s=>Math.sin(.052*s)*3.1+Math.sin(.096*s)*1.15
export const height=s=>-3.45*Math.sin(.047*s)-1.04*Math.sin(.092*s+.4)+.38*Math.sin(.137*s)
export const width=4.15
export function course(l){
 const items=[],holes=[],end=lengths[l]
 for(let k=0,s=0;s<end-30;k++,s+=72){
  const side=k%2?1:-1
  const put=(type,d,x,hp=1)=>{if(s+d<end-22)items.push({type,s:s+d,x,hp})}
  put('zombie',15,0);put('zombie',18,side*2.35)
  put('crate',24,-side*1.6);put('crate',24,0)
  if(s+43<end-22)holes.push({a:s+36,b:s+40,side:k%2?0:(k%4?-1:1)*(l===3?-1:1)})
  put('pad',46,side*1.7)
  put('zombie',53,-side*2);put('zombie',55,0);put('zombie',57,side*2)
  put('crate',64,side*1.8)
  if(l>0)put('spikes',68,-side*1.3)
  if(l===3){put('crate',10,side*2.6);put('zombie',30,-side*2.3);put('zombie',59,-side*2.6)}
  if(l>=2)put('zombie',28,side*2)
 }
 for(let s=6;s<end-18;s+=4){
  const gap=holes.find(g=>s>=g.a-7&&s<=g.b+4)
  const x=gap?-gap.side*1.8:s<17?0:Math.sin(s*.12)*2.25
  items.push({s,x,type:'gem',hp:1,y:gap&&s>=gap.a&&s<=gap.b?2.15:.85})
 }
 const boss={type:'warden',x:0,s:end-9,hp:5+2*l,max:5+2*l}
 items.push(boss)
 return {items,holes,end,boss,l}
}
export function player(i,l){
 return {i,s:0,x:0,vx:0,y:0,vy:0,time:0,walk:0,air:0,score:0,coins:0,hearts:3,kills:0,shield:0,pulse:0,storm:0,shots:[],bursts:[],msg:'',flash:0,level:course(l),save:0,done:false,falls:0,fireId:0}
}
export function party(n,l){
 const level=course(l)
 return Array.from({length:n},(_,i)=>({...player(i,l),level,shared:n>1,x:n===1?0:i?1.2:-1.2,pace:0,offset:0}))
}
export function jump(p){
 if(p.level.rescue||p.done||p.air>=2)return
 p.vy=p.air?7.75:9;p.air++
}
export function enemyX(o,t){return o.x+(o.type==='zombie'?.57*Math.sin(o.s+2*t):o.type==='warden'?1.6*Math.sin(t*1.65):0)}
const enemy=o=>o.type==='zombie'||o.type==='warden'
function burst(p,o,color){
 p.bursts.push({x:enemyX(o,p.time),s:o.s,y:o.type==='warden'?2:1,color,at:p.time})
}
function reward(p,o,dmg,color){
 if(o.hp<=0)return
 o.hp=Math.max(0,o.hp-dmg);o.hit=p.time
 burst(p,o,color)
 if(!o.hp){
  if(enemy(o))p.kills++
  const value=o.type==='warden'?800:o.type==='zombie'?150:60
  p.score+=value;p.flash=.65;p.msg=(o.type==='warden'?'Warden down ':o.type==='crate'?'Smash ':'Zap ')+'+'+value
  if(o.type==='crate'){p.coins++;p.storm=Math.max(0,p.storm-.5)}
 }
}
export function fire(p,key){
 if(p.level.rescue||p.done||p[key]>0)return false
 const bolt=key==='storm'
 p[key]=bolt?3.2:.42
 const list=p.level.items.filter(o=>o.hp>0&&(enemy(o)||o.type==='crate')&&o.s>=p.s-1&&o.s<=p.s+(bolt?29:21))
 list.sort((a,b)=>(a.s+Math.abs(enemyX(a,p.time)-p.x)*1.6)-(b.s+Math.abs(enemyX(b,p.time)-p.x)*1.6))
 const targets=list.slice(0,bolt?5:1)
 const points=targets.map(o=>({s:o.s,x:enemyX(o,p.time),y:o.type==='warden'?2.1:1.13}))
 if(!points.length)points.push({s:p.s+18,x:p.x,y:1.4})
 p.shots.push({bolt,points,at:p.time,id:++p.fireId})
 for(const o of targets)reward(p,o,bolt?3:1,bolt?0x49eaff:0xff9a26)
 return true
}
function fall(p){
 p.falls++;p.hearts--;p.score=Math.max(0,p.score-50)
 p.air=2
 p.level.rescue={who:p.i,at:p.s,elapsed:0,drop:0,to:Math.max(0,p.s-20)}
}
export const fallTime=.56,resetTime=1.36
function rewind(team,r,dt){
 r.elapsed+=dt
 const smooth=x=>x*x*(3-2*x)
 const f=Math.min(1,r.elapsed/fallTime)
 const back=smooth(Math.min(1,Math.max(0,(r.elapsed-fallTime)/(resetTime-fallTime))))
 r.drop=smooth(f)*(1-back)
 for(const p of team){
  p.time+=dt
  p.shots=[];p.bursts=[]
  const start=r['start'+p.i]??={s:p.s,x:p.x,y:p.y,pace:p.pace??p.s}
  const home=p.shared?(p.i?1.2:-1.2):0
  p.s=start.s+(r.to-start.s)*back
  p.pace=start.pace+(r.to-start.pace)*back
  p.x=start.x+(home-start.x)*back
  p.y=p.i===r.who?start.y-4.6*f*f:start.y*(1-back)
  if(p.i===r.who&&back>0)p.y=back<.42?-6:1.9*Math.sin(Math.PI*(back-.42)/.58)
  if(r.elapsed>=resetTime){
   p.s=p.pace=r.to;p.offset=p.vx=p.air=p.vy=p.y=0
   p.hearts||=3;p.shield=1.65;p.flash=1.1;p.msg='Try again!'
  }
 }
 if(r.elapsed>=resetTime)team[0].level.rescue=null
}
export function advance(team,inputs,dt){
 for(let left=dt;left>0;left-=1/90){
  const slice=Math.min(left,1/90),r=team[0].level.rescue
  if(r){rewind(team,r,slice);continue}
  for(const p of team){
   step(p,inputs[p.i],slice)
   if(p.level.rescue){
    // Keep teammates at the same simulation instant when the first player falls.
    for(const other of team.slice(p.i+1)){
     other.s+=p.pace-other.pace
     other.pace=p.pace;other.time=p.time
    }
    break
   }
  }
 }
}
function hurt(p){
 if(p.shield>0)return
 p.hearts--;p.shield=1.65;p.flash=1;p.msg='Shield hit'
 if(p.hearts<=0){
  p.falls++;p.score=Math.max(0,p.score-50)
  p.s=p.shared?p.s:p.save
  if(!p.shared&&p.pace!=null){p.pace=p.s;p.offset=0}
  p.x=p.shared?(p.i?1.2:-1.2):0;p.vx=p.y=p.vy=p.air=0;p.shots=[];p.bursts=[]
  if(!p.hearts){p.hearts=3;p.msg='Checkpoint · −50'}
 }
}
export function step(p,input,dt){
 if(p.done)return
 if(p.level.rescue){if(!p.shared)rewind([p],p.level.rescue,dt);return}
 const {l,end,items,holes,boss}=p.level
 p.time+=dt
 for(const key of ['pulse','storm','flash','shield'])p[key]=Math.max(0,p[key]-dt)
 p.shots=p.shots.filter(o=>p.time-o.at<.34)
 p.bursts=p.bursts.filter(o=>p.time-o.at<.56)
 const v=input.hold?0:6.5+.68*l
 p.vx+=(input.steer*7.1-p.vx)*(1-Math.exp(-dt*14))
 p.x=Math.max(-width+.25,Math.min(width-.25,p.x+p.vx*dt))
 const before=p.s
 const limit=boss.hp?end-18:end
 if(p.pace!=null){
  // Keep the party together even when one player misses a jump.
  p.pace=Math.min(limit,p.pace+v*dt)
  const room=Math.min(2.1,Math.max(0,limit-p.pace)*.5)
  p.offset+=((input.depth||0)*room-p.offset)*(1-Math.exp(-dt*7))
  p.s=Math.min(limit,Math.max(0,p.pace+Math.max(-room,Math.min(room,p.offset))))
 }else p.s=Math.min(limit,p.s+v*dt)
 p.walk+=Math.hypot(p.s-before,p.vx*dt)*1.7
 const gap=holes.find(g=>p.s>=g.a&&p.s<g.b&&(!g.side||p.x*g.side>-.15))
 p.vy-=21*dt;p.y+=p.vy*dt
 if(p.y<=0&&!gap){p.air=p.y=p.vy=0}
 if(gap&&p.y<-.46){fall(p);return}
 if(!gap&&p.s>=p.save+72&&p.s<end-25){p.save=Math.floor(p.s/72)*72;p.hearts=Math.min(3,p.hearts+1)}
 for(const o of items){
  if(!o.hp||Math.abs(o.s-p.s)>.76||Math.abs(enemyX(o,p.time)-p.x)>(o.type==='gem'?1.14:.92))continue
  if(o.type==='gem'){
   if(Math.abs(p.y+.85-o.y)<1.48){p.coins++;p.score+=25;o.hp=0;burst(p,o,0xffda58);p.storm=Math.max(0,p.storm-.25)}
  }else if(o.type==='pad'&&!p.air){p.vy=12;p.air=1;o.hp=0;burst(p,o,0x22ffe2)}
  else if(o.type==='spikes'){if(p.y<.5)hurt(p)}
  else if(p.y>.5&&p.y<1.68&&p.vy<0){reward(p,o,1,0xffca45);p.vy=7;p.air=1}
  else if(p.y<.52){hurt(p);o.hp=0}
 }
 if(boss.hp&&p.s>=end-18){
  boss.since??=p.time
  const phase=(p.time-boss.since)%3.5
  p.wave=phase
  if(phase>2.88&&phase<3.14&&p.y<.58)hurt(p)
 }else p.wave=null
 p.done=p.s>=end
}
