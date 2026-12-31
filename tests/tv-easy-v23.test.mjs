import test from 'node:test';
import assert from 'node:assert/strict';
import {motionGesture,updateTrack,tvHeadDirection} from '../dist/tracking.js';
const pt=(x,y,visibility=1)=>({x,y,visibility});
function body(cx=.5,scale=1,yaw=0,action='neutral',cropped=false){
 const base=Array.from({length:33},()=>pt(0,.1,0));
 const set=(i,x,y,visible=1)=>{base[i]=pt(cx+x*scale,.38+y*scale,visible)};
 set(0,-yaw*.10,-.14);set(7,-.05,-.13);set(8,.05,-.13);set(2,-.025,-.15);set(5,.025,-.15);
 set(11,-.08,0);set(12,.08,0);set(13,-.10,.12);set(14,.10,.12);set(15,-.10,.24);set(16,.10,.24);
 set(23,-.04,.23);set(24,.04,.23);set(25,-.04,.40,cropped?0:1);set(26,.04,.40,cropped?0:1);set(27,-.04,.57,cropped?0:1);set(28,.04,.57,cropped?0:1);
 if(action==='jump')set(15,-.10,-.15);
 if(action==='point'){set(13,-.14,0);set(15,-.22,0);}
 return {x:1-cx,y:.38,size:.23*scale,aspect:1.33,appearance:[1,0],appearanceQuality:1,l:base};
}
test('adult and child calibrate independently and steer the same from relative face yaw',()=>{
 const a={},b={};
 assert.equal(tvHeadDirection(a,body(.72,1),0),1);assert.equal(tvHeadDirection(b,body(.25,.43),0),1);
 tvHeadDirection(a,body(.72,1,-.30),100);tvHeadDirection(b,body(.25,.43,-.30),100);
 assert.equal(tvHeadDirection(a,body(.72,1,-.30),200),-1);
 assert.equal(tvHeadDirection(b,body(.25,.43,-.30),200),-1);
 tvHeadDirection(b,body(.25,.43,0),300);assert.equal(tvHeadDirection(b,body(.25,.43,0),400),1);
 assert.equal(tvHeadDirection(a,body(.72,1,-.30),400),-1);
});
test('easy mode walks slowly without marching and treats neutral face as forward',()=>{
 for(const scale of [1,.43]){
  const s={};updateTrack(s,body(.5,scale),1000);
  const forward=motionGesture(s,body(.5,scale),1100,true,true);
  assert.equal(forward.direction,1);assert.equal(forward.walkStrength,.52);
  motionGesture(s,body(.5,scale,-.3),1200,true,true);
  const reverse=motionGesture(s,body(.5,scale,-.3),1300,true,true);
  assert.equal(reverse.direction,-1);assert.equal(reverse.walkStrength,.52);
 }
});
test('cropped child can jump or point to shoot with no conflict',()=>{
 const s={};const pose=(action='neutral')=>body(.5,.43,0,action,true);
 updateTrack(s,pose(),1000);
 for(let t=1100;t<=1600;t+=100)motionGesture(s,pose(),t,true,true);
 motionGesture(s,pose('jump'),1700,true,true);
 const jump=motionGesture(s,pose('jump'),1800,true,true);
 assert.equal(jump.jump,true);assert.equal(jump.shoot,false);
 motionGesture(s,pose(),1900,true,true);motionGesture(s,pose(),2000,true,true);
 motionGesture(s,pose('point'),2100,true,true);
 motionGesture(s,pose('point'),2200,true,true);
 const shoot=motionGesture(s,pose('point'),2300,true,true);
 assert.equal(shoot.shoot,true);assert.equal(shoot.shootDirection,1);assert.equal(shoot.jump,false);
 assert.equal(motionGesture(s,pose('point'),2400,true,true).shoot,false);
});
test('visible shoulders keep easy strolling through face loss; complete body loss stops; active mode remains stationary',()=>{
 const s={};const d=body();updateTrack(s,d,1000);motionGesture(s,d,1100,true,true);
 const invisible=body();for(const i of [0,2,5,7,8])invisible.l[i].visibility=0;
 const missing=motionGesture(s,invisible,1500,true,true);assert.equal(missing.direction,1);assert.equal(missing.walkStrength,.52);
 for(const i of [11,12])invisible.l[i].visibility=0;
 assert.equal(motionGesture(s,invisible,1900,true,true).direction,0);
 const active={};updateTrack(active,d,1000);assert.equal(motionGesture(active,d,1100,true,false).direction,0);
});

test('adult and tiny child can raise one visible hand, lower it and jump again',()=>{
 for(const size of [1,.30]){
  const s={};
  const pose=(act='neutral')=>{const d=body(.5,size,0,act);d.l[16].visibility=0;return d};
  updateTrack(s,pose(),0);
  motionGesture(s,pose(),100,true,true);
  motionGesture(s,pose('jump'),200,true,true);
  assert.equal(motionGesture(s,pose('jump'),300,true,true).jump,true);
  assert.equal(motionGesture(s,pose('jump'),1000,true,true).jump,false);
  motionGesture(s,pose(),1100,true,true);
  motionGesture(s,pose('jump'),1200,true,true);
  assert.equal(motionGesture(s,pose('jump'),1300,true,true).jump,true);
 }
});
test('wide arms power and both arms overhead leap are distinct and size independent',()=>{
 for(const scale of [1,.30]){
  const s={};
  const pose=act=>{const d=body(.5,scale,0,act==='wide'?'point':'neutral');if(act==='wide'){
    d.l[14]=pt(.5+.14*scale,.38);d.l[16]=pt(.5+.22*scale,.38+.03*scale);
  }else if(act==='leap'){d.l[15]=pt(.5-.1*scale,.38-.15*scale);d.l[16]=pt(.5+.1*scale,.38-.15*scale);}
  return d;};
  updateTrack(s,pose(),0);motionGesture(s,pose(),100,true,true);
  motionGesture(s,pose('wide'),200,true,true);motionGesture(s,pose('wide'),300,true,true);
  const power=motionGesture(s,pose('wide'),400,true,true);
  assert.equal(power.shoot,true);assert.equal(power.shootDirection,1);assert.equal(power.jump,false);
  assert.equal(motionGesture(s,pose('wide'),1100,true,true).shoot,true);
  motionGesture(s,pose(),1200,true,true);
  motionGesture(s,pose('leap'),1300,true,true);
  const leap=motionGesture(s,pose('leap'),1400,true,true);
  assert.equal(leap.jump,true);assert.equal(leap.jumpKind,'leap');assert.equal(leap.shoot,false);
 }
});
test('easy TV ignores knee kick latch and allows independent simultaneous actions',()=>{
 const adult={},child={};
 updateTrack(adult,body(.7),0);updateTrack(child,body(.25,.43),0);
 adult.kickLatched=true;child.kickLatched=true;
 motionGesture(adult,body(.7,1,-.3),100,true,true);
 motionGesture(child,body(.25,.43,0,'jump'),100,true,true);
 const back=motionGesture(adult,body(.7,1,-.3),200,true,true);
 const jump=motionGesture(child,body(.25,.43,0,'jump'),200,true,true);
 assert.equal(back.direction,-1);assert.equal(back.kick,false);
 assert.equal(jump.direction,1);assert.equal(jump.jump,true);
});
test('duck releases independently and does not consume the next raised hand jump',()=>{
 const s={},d=body(.5,.43,0,'neutral',true);updateTrack(s,d,0);
 motionGesture(s,d,100,true,true);
 const lower={...d,y:d.y+.027};
 motionGesture(s,lower,200,true,true);
 const duck=motionGesture(s,lower,300,true,true);
 assert.equal(duck.duck,true);assert.equal(duck.direction,0);
 motionGesture(s,d,400,true,true);
 assert.equal(motionGesture(s,d,500,true,true).duck,false);
 motionGesture(s,body(.5,.43,0,'jump',true),600,true,true);
 assert.equal(motionGesture(s,body(.5,.43,0,'jump',true),700,true,true).jump,true);
});
