import test from 'node:test'
import assert from 'node:assert/strict'
import {teamPairs,naturalHop} from '../dist/family-motion.js'
import {universalBodyGesture} from '../dist/universal-gestures.js'
import * as adventure from '../dist/tracking.js'
import * as race from '../dist/games/animal-run/tracking.js'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
function pose(rise=0,x=.5,u=.18){
 const l=[]
 for(const i of [11,12,23,24])l[i]={x:x+(i%2?.03:-.03),y:.35-rise+(i>20?u:0),visibility:.85}
 return {l,size:u,x,y:.35-rise+u/2,shoulderY:.35-rise,aspect:1,appearance:[.8,.2],appearanceQuality:1}
}
test('small hop after a bent-knee dip works with hidden hands and only fires once per landing',()=>{
 const s={}
 const frames=[0,0,-.05,-.04,.018,.03,.02,0,0,0,0,.019]
 const hits=frames.map((r,i)=>universalBodyGesture(s,pose(r),1000+i*65))
 assert.deepEqual(hits.flatMap((g,i)=>g.jump?[i]:[]),[4,11])
 assert.equal(hits[4].duck,false)
})
test('lean, crouch recovery, camera approach, stale observations and seated bounce do not fire hops',()=>{
 const s={}
 for(const [i,r] of [0,-.04,-.045,0,.003,0].entries())assert.equal(naturalHop(s,pose(r),i*50),false)
 assert.equal(naturalHop(s,pose(.05,.5,.24),310),false)
 assert.equal(naturalHop(s,pose(.1,.5,.24),950),false)
 const seat={}
 for(const [i,r] of [0,.04,0].entries())assert.equal(universalBodyGesture(seat,pose(r),i*60,{standing:false}).jump,false)
 const a={};universalBodyGesture(a,pose(),0,{autoMove:false})
 const d=pose();for(const i of [11,12])d.l[i].x-=.025
 for(let i=1;i<=4;i++){const g=universalBodyGesture(a,d,i*60,{autoMove:false});assert.equal(g.jump,false);if(i===4)assert.equal(g.direction,1)}
})
for(const mod of [adventure,race])test((mod===race?'Race':'Adventure')+' one of three starts, second joins on left, first leaves, returns with third',()=>{
 const slots=[{},{},{}]
 function frame(xs,t){
  const ds=xs.map(x=>pose(0,x))
  const {pairs}=teamPairs(slots,ds,t,mod.matchTracks)
  pairs.forEach((j,i)=>{if(j>=0)mod.updateTrack(slots[i],ds[j],t)})
  return pairs
 }
 assert.deepEqual(frame([.7],1000),[0,-1,-1])
 assert.deepEqual(frame([.71],1060),[0,-1,-1])
 assert.deepEqual(frame([.16,.69],1120),[1,0,-1])
 assert.deepEqual(frame([.16],1180),[-1,0,-1])
 assert.deepEqual(frame([.17,.42,.7],1240),[2,0,1])
})
test('camera starts a three-seat game with a single ready player',()=>{
 const src=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8')
 let starts=0
 const ctx={state:'setup',motionReady:true,registered:true,settings:{players:3},slots:[{present:true,controlReady:true},{},{}],document:{body:{insertBefore(){}}},$(){},startGame(){starts++},setCameraPreviewVisible(){}}
 runInNewContext(src.slice(src.indexOf('function beginCameraWhenReady()'),src.indexOf('function errorDetail(')),ctx)
 ctx.beginCameraWhenReady();assert.equal(starts,1)
})
