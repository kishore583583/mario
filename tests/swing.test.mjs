import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,sword,thrust,wrist} from '../dist/games/prism/swing.js'
import {strike} from '../dist/games/prism/match.js'
for(const i of [0,1]){
 test('P'+(i+1)+' loads, follows through and settles',()=>{
  const b=sword(i,2),side=i?-1:1
  advance(b,1/60,1366,768,0)
  const a=b.angle
  b.seen=1;b.goal.x+=side*.22
  advance(b,1/60,1366,768,17)
  assert.ok((b.angle-a)*side<0)
  for(let k=2;k<12;k++)advance(b,1/60,1366,768,k*17)
  assert.ok((b.angle-a)*side>.2)
  for(let k=12;k<=85;k++)advance(b,1/60,1366,768,k*17)
  assert.ok(!b.live&&Math.abs(b.angle-a)<.005)
  assert.equal(strike(b,{p:b.tip,size:.1},i),undefined)
 })
 for(const fps of [20,60,120])test('P'+(i+1)+' thrust reaches core at '+fps+' fps',()=>{
  const b=sword(i,2)
  advance(b,1/fps,1280,720,0);thrust(b)
  b.goal={x:i?.58:.42,y:.3}
  let hit
  for(let k=1;k<=fps*.22;k++){
   advance(b,1/fps,1280,720,k*1000/fps)
   hit ||= strike(b,{p:b.goal,size:.045},i)
  }
  assert.equal(hit.i,i);assert.ok(hit.pierce)
 })
}
test('wrist rotation tilts blade and forward movement triggers a thrust',()=>{
 const b=sword(0,1)
 wrist(b,{span:.08,tilt:.85},50);wrist(b,{span:.11,tilt:.85},100)
 assert.ok(b.wrist>.5&&b.lunge>0)
})
test('a fast sweep hits with the middle of the blade',()=>{
 const path=Array.from({length:21},(_,i)=>({a:{x:i/20,y:.85},b:{x:i/20,y:.15}}))
 const cut=strike({path,live:true,speed:3},{p:{x:.5,y:.5},size:.05},1)
 assert.ok(cut&&!cut.pierce&&cut.i===1)
})
