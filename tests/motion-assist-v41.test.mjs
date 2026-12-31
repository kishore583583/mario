import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraAssist} from '../dist/camera-assist.js';
import {faceSignal,faceControl,resetFaceActions} from '../dist/face-controls.js';
import {BLASTER_LEVELS,buildBlasterWorld,robotGeometry,blasterEnemyMotion,blasterDifficulty} from '../dist/blaster.js';
import {blasterCameraZoom,coopView,coopZoomForPlayers} from '../dist/co-op-camera.js';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const base={roll:0,jaw:.05,left:.05,right:.05,brow:.1};
function calibrate(s){for(const t of [0,50,100])faceControl(s,base,t);}
test('adaptive camera guide remains visible, dims, fades and parks after stable tracking',()=>{
 const s={};assert.equal(cameraAssist(s,0,{ready:false}),'guide');
 assert.equal(cameraAssist(s,200,{ready:true}),'guide');
 assert.equal(cameraAssist(s,3000,{ready:true}),'dim');
 assert.equal(cameraAssist(s,6200,{ready:true}),'fade');
 assert.equal(cameraAssist(s,7700,{ready:true}),'hidden');
 // A single dropped frame does not flash. Sustained partial loss brings it back.
 assert.equal(cameraAssist(s,7800,{ready:false}),'hidden');
 assert.equal(cameraAssist(s,7950,{ready:true}),'hidden');
 assert.equal(cameraAssist(s,8000,{ready:false}),'hidden');
 assert.equal(cameraAssist(s,8200,{ready:false}),'guide');
 assert.equal(cameraAssist(s,8400,{ready:true}),'guide');
 assert.equal(cameraAssist(s,11300,{ready:true}),'dim');
 assert.equal(cameraAssist(s,11500,{ready:true,force:true}),'guide');
 assert.equal(cameraAssist(s,18000,{ready:true,initial:true}),'guide');
});
test('face landmarker geometry uses eye roll; requires actual expressions and one face',()=>{
 const l=[];l[33]={x:.35,y:.4};l[263]={x:.65,y:.46};l[1]={x:.5,y:.5};l[10]={x:.5,y:.2};l[152]={x:.5,y:.75};
 const result={faceLandmarks:[l],faceBlendshapes:[{categories:[['jawOpen',.1],['eyeBlinkLeft',.2],['eyeBlinkRight',.2],['browInnerUp',.1]].map(([categoryName,score])=>({categoryName,score}))}]};
 const signal=faceSignal(result,1.5);assert.ok(signal.roll>7&&signal.roll<9);
 assert.equal(faceSignal({...result,faceLandmarks:[l,l]}),null);
 assert.equal(faceSignal({...result,faceBlendshapes:[]}),null);
});
test('face controls calibrate before starting, steer in mirrored direction and optionally auto-walk',()=>{
 const s={};assert.equal(faceControl(s,base,0).ready,false);assert.equal(faceControl(s,base,50).ready,false);assert.equal(faceControl(s,base,100).ready,true);
 assert.equal(faceControl(s,{...base,roll:23},160).direction,-1);
 assert.equal(faceControl(s,{...base,roll:-30},220).direction,1);
 for(let t=280;t<800;t+=60)faceControl(s,base,t);
 assert.equal(faceControl(s,base,900).direction,0);assert.equal(faceControl(s,base,960,{autoMove:true}).direction,1);
 assert.equal(faceControl(s,null,1000).direction,0);assert.equal(faceControl(s,base,1060).ready,false);
});
test('talking and mouth opening never trigger face mode jump; even calibration permits natural speech',()=>{
 const s={};const talking={...base,jaw:.95};
 for(const t of [0,50,100])faceControl(s,talking,t);
 assert.equal(s.calibrated,true);
 for(const t of [200,320,1100,1300,1420])assert.equal(faceControl(s,talking,t).jump,false);
 resetFaceActions(s);assert.equal(faceControl(s,talking,2100).jump,false);
});
test('optional double blink never fires on one blink, eyes closed or disabled mode',()=>{
 const s={};calibrate(s);const opts={blinkPower:true},closed={...base,left:.9,right:.9};
 const f=(sig,t)=>faceControl(s,sig,t,opts);
 f(base,150);
 assert.equal(f(closed,200).special,false);assert.equal(f(base,330).special,false);
 assert.equal(f(closed,490).special,false);assert.equal(f(base,680).special,true);
 assert.equal(f(base,750).special,false);
 const disabled={};calibrate(disabled);
 for(const [sig,t] of [[closed,200],[base,330],[closed,490],[base,680]])assert.equal(faceControl(disabled,sig,t).special,false);
});
test('eyebrow lift is a separate held power gesture; tutorial never fires',()=>{
 const s={};calibrate(s);const high={...base,brow:.9};
 assert.equal(faceControl(s,high,180).special,false);assert.equal(faceControl(s,high,430).special,true);
 assert.equal(faceControl(s,high,1800).special,false);
 faceControl(s,base,1900);faceControl(s,high,1950,{tutorial:true});
 assert.equal(faceControl(s,high,2300,{tutorial:true}).special,false);
});
test('all Blaster levels scale enemy count and boss HP monotonically by difficulty and team size',()=>{
 for(const level of BLASTER_LEVELS){
  for(const team of [1,2,3,4]){
   let previous=0,boss=0;
   for(const difficulty of ['family','arcade','expert']){
    const world=buildBlasterWorld(level,665,team,1600,1200,difficulty),count=world.filter(o=>o.robotKind).length,hp=world.find(o=>o.guardian).hp;
    assert.ok(count>previous);assert.ok(hp>boss);previous=count;boss=hp;
   }
  }
  let previous=0,boss=0;
  for(const team of [1,2,3,4]){
   const world=buildBlasterWorld(level,665,team),count=world.filter(o=>o.robotKind).length,hp=world.find(o=>o.guardian).hp;
   assert.ok(count>previous);assert.ok(hp>boss);previous=count;boss=hp;
   assert.ok(world.some(o=>o.type==='platform'&&o.motion));
   assert.ok(world.some(o=>o.type==='platform'&&o.y<665-175));
   const turret=world.find(o=>o.robotKind==='turret'&&o.y<665);assert.ok(turret);assert.equal(blasterEnemyMotion(turret,20).x,turret.x);
  }
 }
 assert.ok(blasterDifficulty('expert').projectile>blasterDifficulty('family').projectile);
 assert.ok(blasterDifficulty('expert').cadence<blasterDifficulty('family').cadence);
});
test('battle view is about 20% wider without changing player-count physics',()=>{
 for(const n of [1,2,3,4]){
  const old=Math.max(.65,Math.min(.88,coopZoomForPlayers(n)*.94)),zoom=blasterCameraZoom(n,1600);
  assert.ok(old/zoom>=1.19&&old/zoom<=1.21);
  assert.equal(coopView(zoom,1600,810,665).width,1600/zoom);
 }
});
test('new mode is separate, opt-in, solo-only and reuses the camera flow',()=>{
 assert.match(html,/data-value="face"/);assert.match(html,/id="faceBlinkRow"/);assert.match(html,/id="difficultyRow"/);
 assert.match(game,/FaceLandmarker\.createFromOptions/);assert.match(game,/outputFaceBlendshapes:true/);
 assert.match(game,/if\(choice==='hands'\|\|choice==='face'\)\{settings.players=1;/);
 assert.match(game,/cameraAssist\(previewAssist,now/);assert.match(game,/if\(motionMode==='face'\)detectFace\(now\)/);
});
