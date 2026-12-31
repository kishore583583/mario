import test from 'node:test'
import assert from 'node:assert/strict'
import {aim,owner} from '../dist/palm.js'
import {tick,match,distance} from '../dist/games/prism/match.js'
const p={x:.21,y:.5,t:100},q={x:.78,y:.4}
test('P1 hand stays locked through reordered results and a brief miss',()=>{
 assert.equal(owner([q,p],null,100),p)
 assert.equal(owner([q,p],p,190),p)
 assert.equal(owner([q],p,205),null)
})
test('dwell activates once and locks until leaving',()=>{
 const s={}
 for(let t=0;t<1300;t+=100)assert.ok(aim(s,'play',p,t)<1)
 assert.equal(aim(s,'play',p,1300),1)
 for(let t=1400;t<4500;t+=100)assert.equal(aim(s,'play',p,t),0)
})
test('open then close fires quickly but a stale sample cannot click',()=>{
 const s={},f={...p,closed:true}
 aim(s,'back',p,100);aim(s,'back',f,180)
 assert.equal(aim(s,'back',f,380),1)
 assert.equal(aim(s,'start',f,1950),0)
})
test('sweep detects hits between frames',()=>{
 assert.equal(distance({x:.5,y:.4},{x:0,y:.4},{x:1,y:.4}),0)
})
for(const n of [1,2])for(const world of [0,1])test('Prism '+n+'P victory on course '+world,()=>{
 const r=match(n,world),fx=[]
 for(let j=0;j<5000&&!r.over;j++){
  const blades=Array.from({length:n},(_,i)=>{
   const bot=r.bots.find(b=>b.i%n===i&&b.u>.54&&b.hurt<=0)
   return bot?{live:true,old:{x:0,y:bot.p.y},tip:{x:1,y:bot.p.y},base:bot.p}:{live:false}
  })
  tick(r,1/60,blades,(b,event)=>fx.push(event))
 }
 assert.ok(r.over&&r.life===6)
 assert.equal(fx.filter(e=>e==='hit').length,r.total)
 assert.ok(fx.includes('shield'))
 assert.ok(r.points.slice(0,n).every(x=>x>0))
})
test('standing still costs shields and ends the round',()=>{
 const r=match(1,0)
 for(let j=0;j<1200;j++)tick(r,1/60,[{live:false}],()=>{})
 assert.ok(r.over&&!r.life)
})
