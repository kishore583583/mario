import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {BLASTER_LEVELS,BLASTER_LENGTHS,BLASTER_NAMES,BLASTER_THEME,buildBlasterWorld,robotCenter,robotGeometry,chooseBlasterAngle,blasterVelocity,damageRobot,canFinishBlaster} from '../dist/blaster.js';
import {ACTION_HERO_IDS,actionExtraSlot,actionRobotArt} from '../dist/action-art.js';
import {universalBodyGesture} from '../dist/universal-gestures.js';
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
test('four distinct themed courses each feature flying machines, mini rovers, and a rideable power machine',()=>{
 assert.equal(BLASTER_LEVELS.length,4);
 for(const level of BLASTER_LEVELS){
  const world=buildBlasterWorld(level,665,4);
  assert.ok(BLASTER_LENGTHS[level]>=22000);
  assert.ok(world.filter(o=>o.robotKind==='mini').length>=7);
  assert.ok(world.filter(o=>o.flying).length>=10);
  assert.ok(world.filter(o=>o.kind==='mech').length>=3);
  const boss=world.find(o=>o.robotKind==='boss');
  assert.equal(boss.wall,BLASTER_THEME[level].wall===true);
  assert.match(html,new RegExp('data-value="'+level+'"'));
  assert.ok(BLASTER_NAMES[level]);assert.equal(canFinishBlaster(world),false);
  assert.equal(damageRobot(boss,boss.maxHp),true); boss.hit=true;assert.equal(canFinishBlaster(world),true);
 }
});
test('diagonal aim targets airborne enemies ahead; horizontal or backward targets remain supported',()=>{
 const origin={x:100,y:590},drone={robotKind:'drone',flying:true,x:420,y:425};
 const angle=chooseBlasterAngle(origin,1,[drone]);
 assert.ok(angle<-.35&&angle>-.8);
 const v=blasterVelocity(1,900,angle);
 assert.ok(v.vx>0&&v.vy<0);
 assert.ok(Math.abs(origin.y+v.vy*(drone.x-origin.x)/v.vx-robotCenter(drone))<1e-6);
 const left={...drone,x:-220};assert.ok(chooseBlasterAngle(origin,-1,[left])<0);
 assert.ok(blasterVelocity(-1,900,-.68).vx<0);
 assert.equal(chooseBlasterAngle(origin,1,[left]),0);
 assert.equal(chooseBlasterAngle(origin,1,[],true),-.68);
 const near={robotKind:'mini',x:160,y:665};assert.equal(chooseBlasterAngle({x:100,y:638},1,[near,drone]),0);
});
test('wall guardians have broad hit geometry, gate stage completion, and distinct art',()=>{
 for(const level of ['fortress','foundry','citadel']){
  const boss=buildBlasterWorld(level).find(o=>o.guardian);
  assert.equal(boss.wall,true);assert.ok(robotGeometry(boss).height>200);assert.ok(robotGeometry(boss).halfWidth>=100);
  assert.equal(actionRobotArt(boss,BLASTER_THEME[level].index).atlas,'reinforcements');
 }
});
test('eight new crouch and diagonal aim frames and all original machine assets exist',()=>{
 const slots=ACTION_HERO_IDS.flatMap(id=>['aim','crouchRun'].map(p=>actionExtraSlot(id,p)));
 assert.equal(new Set(slots).size,8);assert.equal(Math.max(...slots),7);
 for(const f of ['worlds-2','reinforcements','action-poses','machines','foundry-card','citadel-card'])assert.ok(existsSync(new URL('../dist/assets/blaster-'+f+'.webp',import.meta.url)));
 assert.match(game,/p.mechUntil=gameTime\+20/);assert.match(game,/w.damage\+\(mech\?2:0\)/);
 assert.match(game,/isBlaster\(\)&&p.duck\?\.48:1/);
 assert.match(game,/chooseBlasterAngle\(\{x,y\},face,objects/);
});
test('diagonal body reach is debounced without stealing the both-hands jump; duck movement only enabled in Blaster',()=>{
 const s={},size=.2;
 const sample=(up=false,otherUp=false,dip=false)=>{const l=[];const p=(i,x,y)=>l[i]={x:.5+x*size,y:.4+y*size+(dip?.1:0),visibility:1,z:0};
 p(11,-.25,0);p(12,.25,0);p(23,-.15,.85);p(24,.15,.85);p(13,-.38,.2);p(14,.38,.2);p(15,up?-.8:-.35,up?-.5:.65);p(16,otherUp?.8:.35,otherUp?-.5:.65);return {l,size,x:.5,y:dip?.6:.5,aspect:1};};
 const opt={autoMove:true,diagonalAim:true,crouchMove:true};for(let i=0;i<4;i++)universalBodyGesture(s,sample(),i*120,opt);
 const reach=Array.from({length:4},(_,i)=>universalBodyGesture(s,sample(true),600+i*120,opt));
 assert.ok(reach.some(g=>g.aimUp&&g.shoot));assert.ok(!reach.some(g=>g.jump));
 const jump=Array.from({length:4},(_,i)=>universalBodyGesture(s,sample(true,true),1200+i*120,opt));assert.ok(jump.some(g=>g.jump));
 const a={},b={};for(let i=0;i<4;i++){universalBodyGesture(a,sample(),i*120,opt);universalBodyGesture(b,sample(),i*120,{autoMove:true})}
 let ga,gb;for(let i=0;i<4;i++){ga=universalBodyGesture(a,sample(false,false,true),800+i*120,opt);gb=universalBodyGesture(b,sample(false,false,true),800+i*120,{autoMove:true});}
 assert.equal(ga.duck,true);assert.equal(ga.direction,1);assert.equal(gb.duck,true);assert.equal(gb.direction,0);
});
