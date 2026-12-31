import test from 'node:test';
import assert from 'node:assert/strict';
import {inferenceDelay,cameraCaptureConstraints,handControl} from '../dist/tracking.js';
import {universalBodyGesture} from '../dist/universal-gestures.js';
import {BLASTER_LEVELS,buildBlasterWorld,robotGeometry} from '../dist/blaster.js';
import {blasterCameraZoom,coopZoomForPlayers} from '../dist/co-op-camera.js';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
function pose(kind='rest',size=.19,visibility=1){
 const l=[];const p=(i,x,y,z=0)=>l[i]={x:.5+x*size,y:.4+y*size,z:z*size,visibility};
 const dx=kind==='left'?.33:kind==='right'?-.33:0;
 p(11,-.27+dx,0);p(12,.27+dx,0);p(23,-.17,.85);p(24,.17,.85);p(0,dx,-.42);
 p(13,-.35+dx,.3);p(14,.35+dx,.3);
 let a=[-.34,.65,0],b=[.34,.65,0];
 if(kind==='jump')a=[-.3,-.55,0],b=[.3,-.55,0];
 if(kind==='one')a=[-.3,-.55,0];
 if(kind==='wide')a=[-.99,.04,0],b=[.99,.04,0],p(13,-.6,.05),p(14,.6,.05);
 if(kind==='attack')a=[-.28,.26,-.80];
 p(15,a[0]+dx,a[1],a[2]);p(16,b[0]+dx,b[1],b[2]);
 return {l,size,x:.5,y:.5,aspect:1};
}
test('strong jumps trigger on first confident frame at child and adult scale; no repeat on hold',()=>{
 for(const size of [.08,.33]){
  const s={},g=(kind,t)=>universalBodyGesture(s,pose(kind,size),t,{autoMove:false});
  g('rest',0);assert.equal(g('one',60).jump,false);
  assert.equal(g('jump',120).jump,true);
  assert.equal(g('jump',920).jump,false);
  g('rest',1000);assert.equal(g('jump',1080).jump,true);
 }
});
test('lower-confidence jump still requires confirmation',()=>{
 const s={};universalBodyGesture(s,pose('rest'),0);
 assert.equal(universalBodyGesture(s,pose('jump',.19,.5),60).jump,false);
 assert.equal(universalBodyGesture(s,pose('jump',.19,.5),120).jump,true);
});
test('confident lean, wide special and reach react immediately; released reach ceases firing',()=>{
 const s={},g=(kind,t)=>universalBodyGesture(s,pose(kind),t,{autoMove:false});
 g('rest',0);assert.equal(g('left',60).direction,-1);assert.equal(g('right',120).direction,1);
 g('rest',180);assert.equal(g('wide',240).special,true);assert.equal(g('wide',1200).special,false);
 g('rest',1260);const attack=g('attack',1320);assert.equal(attack.shoot,true);assert.equal(attack.fireHeld,true);
 assert.equal(g('rest',1380).fireHeld,false);
});
test('hand shooting starts after 150ms in Blaster instead of 420ms for ordinary platform gestures',()=>{
 const shot={shape:'shoot',facing:1,face:.8,extended:3},s={},normal={};
 for(const t of [0,60,150]){const fast=handControl(s,shot,t,{fastFire:true});const slow=handControl(normal,shot,t);if(t===150){assert.equal(fast.shoot,true);assert.equal(fast.fireHeld,true);assert.equal(slow.shoot,false)}}
 assert.equal(handControl(s,{shape:'neutral',facing:1},180,{fastFire:true}).fireHeld,false);
});
test('camera requests 30fps and avoids excess post-inference delay',()=>{
 for(const n of [1,2,3,4]){assert.equal(cameraCaptureConstraints(n).video.frameRate.ideal,30);assert.ok(inferenceDelay(120,n)<=15)}
 assert.equal(cameraCaptureConstraints(4).video.width.ideal,960);
 assert.ok(cameraCaptureConstraints(1,true).video.width.ideal<cameraCaptureConstraints(1).video.width.ideal);
 assert.match(game,/const modelTask=loadTrackingModel\(attempt\)/);assert.match(game,/runtimeCache/);assert.match(game,/forceCPU:true/);
});
test('the tutorial and camera setup both expose working back controls',()=>{
 assert.match(html,/id="tutorialBack"[^>]*aria-label="Back to games"/);
 assert.match(game,/\$\('#tutorialBack'\).onclick=returnMenu/);
 assert.match(game,/\$\('#cancelMotion'\).onclick=returnMenu/);
});
test('every Blaster stage has a visible opening encounter at portrait and landscape widths',()=>{
 for(const level of BLASTER_LEVELS)for(const w of [360,650,1600])for(const n of [1,2,3,4]){
  const zoom=blasterCameraZoom(n,w),view=w/zoom;
  assert.ok(zoom<=coopZoomForPlayers(n));
  const world=buildBlasterWorld(level,665,n,view,w);
  const opening=world.filter(o=>o.robotKind&&o.x-robotGeometry(o).halfWidth<view);
  assert.ok(opening.length>=1,level+' '+w+' '+n);
  assert.ok(opening[0].x>w*.4+160);
  assert.ok(world.filter(o=>o.robotKind).length>=45);
 }
});
test('Blaster action girls offered directly and as a roster group',()=>{
 assert.match(html,/id="actionGirlPicks"/);
 assert.match(game,/\[78,80\]\.map/);
 assert.match(game,/rosterFilter==='Action girls'/);
});
