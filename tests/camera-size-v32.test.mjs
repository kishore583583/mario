import test from 'node:test';
import assert from 'node:assert/strict';
import {singleCameraStep,coopCameraStep,CAMERA_ZONES,coopZoomForPlayers} from '../dist/co-op-camera.js';
import {heroBaseScale,heroGeometryScale} from '../dist/hero-scale.js';
test('single-player camera holds across entire 20–50% zone, including reverse movement',()=>{
 const w=1600,c=1000;
 assert.deepEqual(CAMERA_ZONES.solo,[.20,.50]);
 for(const x of [c+w*.20,c+w*.25,c+w*.40,c+w*.50,c+w*.35,c+w*.20])assert.equal(singleCameraStep(c,x,w,1/60),c);
 assert.ok(singleCameraStep(c,c+w*.54,w,1/60)>c);
 assert.ok(singleCameraStep(c,c+w*.16,w,1/60)<c);
});
test('two to four players roam independently across 15–85% dead zone',()=>{
 for(const players of [2,3,4]){
  const w=1600/coopZoomForPlayers(players),c=700;
  for(const [a,b] of [[.15,.75],[.3,.85],[.35,.60],[.2,.78]])assert.equal(coopCameraStep(c,c+w*a,c+w*b,w,1/60),c);
  assert.ok(coopCameraStep(c,c+w*.20,c+w*.90,w,1/60)>c);
  assert.ok(coopCameraStep(c,c+w*.10,c+w*.70,w,1/60)<c);
 }
});
test('fast movement on narrow portrait viewport does not clip the hero',()=>{
 let camera=0,x=150;const w=420,dt=1/60;
 for(let i=0;i<1000;i++){x+=6;camera=singleCameraStep(camera,x,w,dt);assert.ok(x-camera<=w*.94+1e-7);assert.ok(x-camera>=w*.06-1e-7);}
 for(let i=0;i<800;i++){x-=6;camera=singleCameraStep(camera,x,w,dt);assert.ok(x-camera>=w*.06-1e-7);}
});
test('human heroes are ten percent smaller, Bubbles and small companions proportionate, growth preserved',()=>{
 assert.equal(heroBaseScale(16),.9);assert.equal(heroBaseScale(27),.9);assert.equal(heroBaseScale(6),.68);
 for(let i=0;i<77;i++)assert.ok(heroBaseScale(i)<=.9&&heroBaseScale(i)>=.68);
 assert.ok(heroBaseScale(6)<heroBaseScale(8));assert.ok(heroBaseScale(8)<heroBaseScale(16));
 assert.ok(Math.abs(heroGeometryScale({avatar:16,bodyScale:1.3})-1.17)<1e-8);
 assert.equal(heroGeometryScale({avatar:6,bodyScale:1}),.68);
});

test('continuous single-player forward running keeps a clear view of the upcoming right half',()=>{
 const w=1600,dt=1/60;let x=800,c=0;
 for(let i=0;i<720;i++){x+=240*dt;const next=singleCameraStep(c,x,w,dt);assert.ok(next>=c&&next-c<=w*.85*dt);c=next;}
 assert.ok((x-c)/w>=.50&&(x-c)/w<.55);
 // Reversing within the new movement zone must stop panning immediately.
 const inside=c+w*.35;assert.equal(singleCameraStep(c,inside,w,dt),c);
 assert.ok(singleCameraStep(c,c+w*.19,w,dt)<c);
});
