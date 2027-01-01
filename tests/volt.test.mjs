import {test} from 'node:test'
import assert from 'node:assert/strict'
import {match,step,fire,change,guns} from '../dist/games/volt/combat.js'
const noop=()=>{}
for(let k=0;k<guns.length;k++)test('Volt '+guns[k].name+' scores and recharges',()=>{
 const r=match(1,0,[k]),p=r.players[0]
 r.bots=[{p:{x:.5,y:.46},size:.06,hp:1,u:.6}]
 const events=[]
 fire(r,p,1,1,(kind,e)=>events.push(kind))
 assert.deepEqual(events,['shot','kill']);assert.ok(p.score>0)
 r.bots=[];r.next=20
 p.ammo[k]=1;p.cool=0
 fire(r,p,1,1,noop);assert.ok(p.reload[k]>0)
 change(p);assert.equal(p.id,(k+1)%8)
 for(let i=0;i<61;i++)step(r,1/60,1,1,noop)
 assert.equal(p.ammo[k],guns[k].cap)
})
test('Volt independent players and chain hits',()=>{
 const r=match(2,1),[p,q]=r.players
 change(q,3);q.x=.4
 r.bots=[.4,.58,.74].map(x=>({p:{x,y:.46},size:.06,hp:2,u:.6}))
 fire(r,q,1,1,noop)
 assert.ok(q.score>=300);assert.equal(p.score,0)
 assert.equal(p.ammo[3],guns[3].cap)
})
for(const n of [1,2])for(const world of [0,1])test('Volt '+n+'P district '+world+' clears three Wardens',()=>{
 const r=match(n,world)
 let kills=0
 for(let j=0;j<6000&&!r.over;j++){
  for(const p of r.players){
   const b=r.bots[p.i]||r.bots[0]
   if(b){p.x=b.p.x;p.y=b.p.y;p.down=true}
  }
  step(r,1/60,1.7,1,(type,b)=>{if(type==='kill'&&b.boss)kills++})
 }
 assert.ok(r.over&&r.life>0);assert.equal(kills,3)
})
test('Volt breaches end a session',()=>{
 const r=match(1,1)
 for(let i=0;i<1500;i++)step(r,1/60,1,1,noop)
 assert.ok(r.over&&!r.life)
})
