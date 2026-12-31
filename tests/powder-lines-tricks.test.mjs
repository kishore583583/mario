import test from 'node:test'
import assert from 'node:assert/strict'
import {gatesAt,resetTricks,trickStep,takeoff} from '../dist/games/ski/tricks.js'
const rider=x=>{const p={x,lift:0,vy:0};resetTricks(p);return p}
test('independent ring scores and tucked bonus, no points on a miss',()=>{
 const p=rider(-2.35),q=rider(2.35),g=gatesAt(31,2,()=>0)
 p.tuck=1
 for(let i=0;i<3;i++)for(const r of [p,q])trickStep(r,g,32+i,.8,.05,1)
 assert.equal(p.points,150);assert.equal(q.points,100)
 const miss=rider(-10);trickStep(miss,g,32,.5,.05,1);assert.equal(miss.points,0)
})
for(const speed of [10,12,17])test('sky ring and flip at '+speed+' m/s',()=>{
 const g=gatesAt(54,1,()=>0),p=rider(g.find(g=>g.ramp).x)
 p.prime=2;let peak=0
 for(let i=0;i<150;i++){
 const {angle}=trickStep(p,g,54+i*speed/60,speed/60,1/60,i/60)
 peak=Math.max(peak,angle)
 }
 assert.ok(peak>6.27);assert.equal(p.points,500);assert.equal(p.ringCount,1);assert.equal(p.lift,0)
})
test('regular jump lands without points',()=>{
 const p=rider(0);takeoff(p,6.4)
 for(let i=0;i<30;i++)trickStep(p,[],i,1,.05,i*.05)
 assert.equal(p.lift,0);assert.equal(p.points,0)
})
