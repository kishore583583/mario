import {test} from 'node:test'
import assert from 'node:assert/strict'
import {race,step,rank} from '../dist/games/wake/race.js'
for(const level of [0,1])for(const n of [1,2])test('Wake course '+level+' with '+n+' drivers',()=>{
 const r=race(n,level)
 for(let i=0;i<9000&&r.finished<5;i++){
  step(r,[{boost:true},{brake:true,steer:1}],1/60)
  if(n===2)assert.ok(Math.abs(r.boats[0].s-r.boats[1].s)<14)
 }
 assert.equal(r.finished,5)
 assert.deepEqual(r.boats.map(b=>rank(r,b)).sort(),[1,2,3,4,5])
})
test('Wake charges boost, counts each gate once, and launches from ramps',()=>{
 const r=race(1,0),b=r.boats[0]
 step(r,[{boost:true}],.01)
 assert.equal(b.charge,0)
 for(const o of r.items.slice(0,5)){
  b.x=o.x;b.s=o.s
  step(r,[],.01);step(r,[],.01)
 }
 assert.equal(b.score,3);assert.equal(b.hits,2);assert.ok(b.air>0)
})
