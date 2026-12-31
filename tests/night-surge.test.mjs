import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,resetTime,step,jump,player,fire,lengths,party} from '../dist/games/surge/play.js'
import {burst} from '../dist/games/fx/surge.js'
const tick=(p,steer=0)=>step(p,{steer},1/90)
test('storm chains, respects cooldown and keeps scores separate',()=>{
 const a=player(0,0),b=player(1,0)
 assert.ok(fire(a,'storm'));assert.ok(a.kills===2);assert.ok(a.shots[0].points.length===4)
 assert.equal(fire(a,'storm'),false);assert.equal(b.kills,0);assert.equal(b.score,0)
 assert.notDeepEqual(burst(1),burst(0))
})
test('double jump stops at two and pulse hits one target',()=>{
 const a=player(0,1);jump(a);tick(a);jump(a);tick(a);const v=a.vy;jump(a);assert.equal(a.vy,v)
 fire(a,'pulse');assert.equal(a.kills,1);assert.equal(fire(a,'pulse'),false)
})
test('missed pit returns to solid ground',()=>{
 const a=player(0,1);a.s=37;a.x=a.level.holes[0].side;for(let k=0;k<24;k++)tick(a)
 assert.equal(a.falls,1)
 const hit=a.level.rescue.at
 for(let k=0;k<27;k++)tick(a)
 assert.ok(a.y<-2)
 for(let k=0;k<96;k++)tick(a)
 assert.ok(Math.abs(a.s-(hit-20))<2);assert.equal(a.y,0)
})
for(let l=0;l<lengths.length;l++)test('can run, jump, defeat warden and finish stage '+l,()=>{
 const a=player(0,l)
 for(let i=0;i<11000&&!a.done;i++){
  const gap=a.level.holes.some(g=>g.a-a.s<1.75&&g.a>a.s)
  if(!a.air&&(gap||a.wave>2.57||a.level.items.some(o=>o.type==='spikes'&&o.s-a.s<2&&o.s>a.s)))jump(a)
  if(a.level.items.some(o=>o.hp&&['zombie','crate','warden'].includes(o.type)&&o.s-a.s<18&&o.s>=a.s))fire(a,'pulse')
  tick(a)
 }
 assert.equal(a.s,lengths[l]);assert.equal(a.level.boss.hp,0);assert.ok(a.done)
})
for(let l=0;l<lengths.length;l++)test('shared stage '+l+' stays together after misses and shares combat',()=>{
 const [a,b]=party(2,l)
 assert.equal(a.level,b.level)
 fire(a,'storm')
 assert.equal(b.level.items[0].hp,0)
 assert.equal(b.score,0)
 for(let i=0;i<17000&&!a.done;i++){
  fire(a,'pulse')
  if(a.falls+b.falls)for(const p of [a,b]){
   if(!p.air&&p.level.holes.some(g=>g.a>p.s&&g.a-p.s<1.55))jump(p)
  }
  advance([a,b],[{steer:-1,depth:1},{steer:1,depth:-1}],1/90)
  assert.ok(Math.abs(a.s-b.s)<=4.21)
  if(i===180)assert.ok(a.s-b.s>4)
 }
 assert.ok(a.done&&b.done&&a.falls+b.falls>0)
})
import {PerspectiveCamera,Vector3} from '../dist/games/animal-run/vendor/three.module.min.js'
import {path,height} from '../dist/games/surge/play.js'
import {follow} from '../dist/games/surge/follow.js'
test('both sides stay in frame even at full fore and aft travel',()=>{
 for(const n of [1,2])for(const aspect of [.45,.75,1,1.45,1.9,2.4]){
  const camera=new PerspectiveCamera(58,aspect,.08,125)
  for(let s=0;s<Math.max(...lengths);s+=2)for(const lift of [0,3.6]){
   follow(camera,s,n,lift)
   camera.updateMatrixWorld()
   for(const d of [-2.1,2.1])for(const side of [-4.3,4.3])for(const y of [0,lift+2]){
    const v=new Vector3(path(s+d)+side,height(s+d)+y,-s-d).project(camera)
    assert.ok(Math.abs(v.x)<.99&&Math.abs(v.y)<.99,[aspect,s,d,v.x,v.y].join(' '))
   }
  }
 }
})
test('shared fall rewinds once without penalizing partner',()=>{
 const team=party(2,0),[a,b]=team
 for(const p of team){p.s=p.pace=35;p.score=100}
 const inputs=[{steer:0},{steer:0}]
 advance(team,inputs,.9)
 const r=a.level.rescue
 assert.equal(r.who,1)
 assert.equal(fire(a,'storm'),false)
 advance(team,inputs,resetTime-r.elapsed+.000001)
 assert.equal(a.level.rescue,null)
 for(const p of team)assert.ok(Math.abs(p.s-r.at+20)<.01)
 assert.equal(a.coins,1)
 assert.deepEqual(team.map(p=>[p.score,p.hearts]),[[125,3],[50,2]])
})
test('neutral feet sit in the lower 15 percent across screens',()=>{
 for(const aspect of [.45,1,1.5,2.3]){
  const camera=new PerspectiveCamera(58,aspect,.08,125)
  follow(camera,55,2,0,0);camera.updateMatrixWorld()
  const feet=new Vector3(path(55),height(55),-55).project(camera)
  assert.ok(feet.y<-.7&&feet.y>-.82)
 }
})
test('every pit approach and crossing keeps full speed',()=>{
 for(let l=0;l<lengths.length;l++){
  const team=party(2,l),speed=6.5+.68*l
  for(const gap of team[0].level.holes){
   for(const p of team){p.pace=p.s=gap.a-7;p.y=0;p.air=0}
   const move=[{steer:0},{steer:0}]
   advance(team,move,6/speed)
   for(const p of team){assert.ok(Math.abs(p.s-gap.a+1)<.001);jump(p)}
   advance(team,move,5.2/speed)
   for(const p of team)assert.ok(Math.abs(p.s-gap.b-.2)<.001)
  }
 }
})
