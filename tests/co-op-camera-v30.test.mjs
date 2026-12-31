import test from 'node:test';
import assert from 'node:assert/strict';
import {COOP_ZOOM,coopView,coopCameraStep,coopSpreadFactor} from '../dist/co-op-camera.js';
test('two-player view shows about 18% more world without changing the ground position',()=>{
 for(const [w,h,g] of [[1600,810,665],[600,810,665],[2400,810,665]]){
  const v=coopView(COOP_ZOOM,w,h,g);
  assert.ok(v.width>w*1.17);assert.equal(v.height*v.zoom,h);
  assert.equal((g+v.offsetY)*v.zoom,g);assert.equal(v.width*v.zoom,w);
  assert.deepEqual(coopView(1,w,h,g),{zoom:1,width:w,height:h,ground:g,offsetY:0});
 }
});
test('camera stays still during small independent movements',()=>{
 assert.equal(coopCameraStep(1000,1600,1810,1600,1/60),1000);
 assert.equal(coopCameraStep(1000,1640,1790,1600,1/60),1000);
});
test('two separated players stay within the shared screen during a long forward scroll',()=>{
 const w=1600/COOP_ZOOM;let x=0,left=300,right=500;
 for(let f=0;f<1200;f++){
  left+=3;right+=4;const next=coopCameraStep(x,left,right,w,1/60);
  assert.ok(Math.abs(next-x)<=w*.85/60+1e-8);
  x=next;assert.ok(left>=x-2);assert.ok(right<=x+w+2);
 }
});
test('gradual co-op braking gives child time to catch up or reverse',()=>{
 const w=1600;
 assert.equal(coopSpreadFactor(w*.3,w),1);
 assert.ok(coopSpreadFactor(w*.63,w)>0&&coopSpreadFactor(w*.63,w)<1);
 assert.equal(coopSpreadFactor(w*.72,w),0);
});
