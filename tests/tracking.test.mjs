import test from 'node:test';
import assert from 'node:assert/strict';
import {updateTrack,motionGesture,matchTracks} from '../dist/tracking.js';
const pt=(x,y)=>({x,y,visibility:1});
function pose(cx=.5,raised=false,lean=0){
 const l=Array.from({length:33},()=>pt(cx,.4));
 l[0]=pt(cx+lean,.23);l[11]=pt(cx-.08+lean,.33);l[12]=pt(cx+.08+lean,.33);
 l[15]=pt(cx-.1+lean,raised?.2:.57);l[16]=pt(cx+.1+lean,.57);
 l[23]=pt(cx-.04,.56);l[24]=pt(cx+.04,.56);l[25]=pt(cx-.04,.73);l[26]=pt(cx+.04,.73);
 l[27]=pt(cx-.04,.9);l[28]=pt(cx+.04,.9);
 return{x:1-cx,y:.445,size:.23,aspect:1.33,appearance:[1,0],appearanceQuality:1,l};
}
test('a held raised hand causes one jump, not repeated jumps',()=>{
 const s={registered:false};updateTrack(s,pose(),1000);
 for(let t=1100;t<=1600;t+=100)motionGesture(s,pose(),t,true);
 assert.equal(motionGesture(s,pose(.5,true),1700,true).jump,false);
 assert.equal(motionGesture(s,pose(.5,true),1800,true).jump,true);
 assert.equal(motionGesture(s,pose(.5,true),1900,true).jump,false);
});
test('couch lean drives direction after stable observations',()=>{
 const s={registered:false};updateTrack(s,pose(),1000);
 motionGesture(s,pose(),1300,false);motionGesture(s,pose(.5,false,.12),1400,false);
 assert.equal(motionGesture(s,pose(.5,false,.12),1500,false).direction,-1);
});
test('distinct clothing identities survive a side swap',()=>{
 const a={registered:false},b={registered:false};
 let left=pose(.25),right=pose(.75);right.appearance=[0,1];
 updateTrack(a,left,1000);updateTrack(b,right,1000);
 assert.deepEqual(matchTracks([a,b],[{...right,x:.75},{...left,x:.25}],1700).pairs,[1,0]);
});
test('standing player can steer and jump with legs and one wrist out of frame',()=>{
 const s={registered:false};
 const cropped=(raised=false,lean=0)=>{const d=pose(.5,raised,lean);for(const i of [25,26,27,28,16])d.l[i].visibility=0;return d;};
 updateTrack(s,cropped(),1000);
 for(let t=1100;t<=1600;t+=100){const g=motionGesture(s,cropped(),t,true);assert.equal(g.direction,0)}
 motionGesture(s,cropped(false,.12),1700,true);
 const steer=motionGesture(s,cropped(false,.12),1800,true);assert.equal(steer.direction,-1);assert.ok(steer.walkStrength>=.72);
 assert.equal(motionGesture(s,cropped(),1900,true).direction,0);
 motionGesture(s,cropped(true),2000,true);assert.equal(motionGesture(s,cropped(true),2100,true).jump,true);
 assert.equal(motionGesture(s,cropped(true),2200,true).jump,false);
 motionGesture(s,cropped(),2300,true);motionGesture(s,cropped(),2400,true);motionGesture(s,cropped(true),2500,true);assert.equal(motionGesture(s,cropped(true),2600,true).jump,true);
});
test('one tracked child stays matched when the other is missing',()=>{
 const a={registered:false},b={registered:false};const left=pose(.25),right=pose(.75);right.appearance=[0,1];
 updateTrack(a,left,1000);updateTrack(b,right,1000);
 assert.deepEqual(matchTracks([a,b],[right],1500).pairs,[-1,0]);
 assert.deepEqual(matchTracks([a,b],[right,left],2300).pairs,[1,0]);
});
