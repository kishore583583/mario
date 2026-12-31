import test from 'node:test'
import assert from 'node:assert/strict'
import {course,rider,step,jump,lengths} from '../dist/games/ridge/race.js'
const drive=(p,c,l=0,steer=0)=>step(p,{steer,brake:0,throttle:true},l,c,1/90)
for(let l=0;l<3;l++)test('independent finishes '+l,()=>{
 const c=course(l),a=rider(0,2),b=rider(1,2)
 for(let i=0;i<24000&&!(a.done&&b.done);i++){drive(a,c,l);drive(b,c,l,1)}
 assert.equal(a.s,lengths[l]);assert.equal(b.s,lengths[l]);assert.ok(a.time<b.time)
})
test('ramp flip lands and scores once',()=>{
 const p=rider(0,1),c=[{kind:'ramp',s:6,x:0,span:2}]
 jump(p,c);for(let j=0;j<200;j++)drive(p,c)
 assert.equal(p.score-25*p.coins,300);assert.equal(p.y,0)
})
test('jump clears log',()=>{
 const p=rider(0,1),c=[{kind:'log',s:3,x:0,span:2}]
 jump(p,c);for(let j=0;j<50;j++)drive(p,c)
 assert.equal(p.score,125)
})
test('braking reduces speed and interrupts acceleration',()=>{
 const a=rider(0,1),b=rider(1,2)
 a.v=b.v=15
 for(let i=0;i<75;i++){drive(a,[]);step(b,{steer:1,brake:1,throttle:true},0,[],1/90)}
 assert.ok(a.v>b.v+4);assert.ok(b.slip>.35);assert.ok(Math.abs(b.bank)<.2)
})
test('impact compresses suspension, settles and keeps forward momentum',()=>{
 const p=rider(0,1)
 jump(p,[])
 let peak=0
 for(let i=0;i<200;i++){drive(p,[]);peak=Math.max(peak,p.compression)}
 assert.equal(p.landings,1);assert.ok(peak>.07);assert.ok(p.compression<.04);assert.ok(p.s>12)
})
test('steering requires traction and heading takes time to recover',()=>{
 const p=rider(0,1)
 for(let j=0;j<40;j++)drive(p,[],0,1)
 assert.ok(p.vx>1&&p.bank>.28)
 drive(p,[],0,-1);assert.ok(p.vx>0)
 jump(p,[]);const v=p.vx
 for(let i=0;i<10;i++)drive(p,[],0,-1)
 assert.ok(Math.abs(p.vx-v)<.4)
})
test('a slow impact cannot add speed',()=>{
 const p=rider(0,1);p.v=3
 drive(p,[{kind:'log',s:.01,x:0,span:2}]);assert.ok(p.v<=3);assert.ok(p.hit>0)
})
import {forest} from '../dist/games/ridge/forest.js'
import {width} from '../dist/games/ridge/race.js'
for(const [level,len] of lengths.entries())test('continuous deciduous cover on both banks, trail '+level,()=>{
 let seed=112
 const rows=[]
 forest(level,len,width(level),()=> (seed=seed*16807%2147483647)/2147483647,tree=>rows.push(tree))
 for(const bank of [-1,1]){
  const near=rows.filter(a=>a.bank===bank&&a.layer===0)
  assert.ok(near[0].s<0&&near.at(-1).s>len)
  assert.equal(new Set(near.map(a=>a.species)).size,2)
  near.forEach((a,i)=>{assert.ok(Math.abs(a.offset)>width(level));if(i)assert.ok(a.s-near[i-1].s<8)})
 }
})
import {crossing,onDeck} from '../dist/games/ridge/crossings.js'
import {height} from '../dist/games/ridge/race.js'
for(const [level,len] of lengths.entries())test('level decks and connected riverbanks '+level,()=>{
 for(let s=0;s<len;s+=.25){
  if(onDeck(s))assert.equal(height(s,level),height(crossing(s),level))
  assert.ok(Math.abs(height(s+.25,level)-height(s,level))<.16)
 }
})
import {half,hole,coinLane,bridgeStep,breakSide} from '../dist/games/ridge/crossings.js'
test('long bridges and broken decks have a connected coin route',()=>{
 const spans=new Set()
 for(let s=0;s<900;s+=.25){
  spans.add(2*half(s))
  if(hole(s))assert.ok(hole(s)*coinLane(s)<-1)
 }
 assert.ok(spans.has(64));assert.equal(spans.size,4)
})
test('grounded rider recovers once, airborne rider clears the missing planks',()=>{
 const a=rider(0,1),b=rider(1,2)
 for(const p of [a,b]){p.s=36;p.x=breakSide(36)*2}
 b.y=.8;bridgeStep(a);bridgeStep(b);const v=a.v
 bridgeStep(a);assert.equal(a.v,v);assert.ok(v<b.v);assert.equal(b.x,2)
})
test('each rider collects their own coin only once',()=>{
 const a=rider(0,2),b=rider(1,2)
 for(let i=0;i<100;i++)drive(a,[])
 assert.equal(a.coins,1);assert.equal(a.score,25);assert.equal(b.coins,0)
 for(let i=0;i<100;i++)drive(b,[])
 assert.equal(b.coins,1);assert.equal(b.score,25)
})
