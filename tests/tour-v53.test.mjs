import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,metres,advance,surface,resolve,safeWidth,cue,hazardX} from '../dist/games/ski/tour.js'
for(let l=0;l<3;l++)test('two minute course '+(l+1),()=>{
 const route=schedule(l)
 let clock=0
 for(let i=0;i<1190;i++)clock=advance(clock,.1,true)
 assert.ok(clock<120)
 assert.equal(advance(clock,12,false),clock)
 assert.equal(advance(clock,2,true),120)
 assert.equal(metres(120,l),route.end)
 assert.equal(cue(route,24),'Ice tunnel')
 assert.ok(route.hazards.some(h=>h.fall))
 assert.ok(route.hazards.some(h=>!h.fall))
 assert.ok(safeWidth(116,l)<safeWidth(96,l))
 for(const s of route.drops)assert.ok(surface(s,route)>surface(s+10,route))
 const h=route.hazards[0],x=hazardX(h,h.t,()=>0)
 const p={x,lift:0,points:100,bumps:0,safeAt:0},q={...p,lift:1.4}
 for(const skier of [p,q])resolve(skier,route,h.s+.1,h.s-.1,h.t,()=>0)
 assert.equal(p.points,50);assert.equal(q.points,225)
 assert.equal(p.bumps,1);assert.equal(q.bumps,0)
})
