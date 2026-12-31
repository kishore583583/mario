import test from 'node:test';
import assert from 'node:assert/strict';
import {universalBodyGesture,resetUniversal} from '../dist/universal-gestures.js';
import {BLASTER_LEVELS,BLASTER_LENGTHS,buildBlasterWorld,WEAPONS,bossPhase,damageRobot,canFinishBlaster} from '../dist/blaster.js';
import {coopZoomForPlayers} from '../dist/co-op-camera.js';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const pose=(kind='rest',size=.20)=>{
 const l=[];const p=(i,x,y,z=0)=>l[i]={x:.5+x*size,y:.4+y*size,z:z*size,visibility:1};
 const dx=kind==='left'?.23:kind==='right'?-.23:0;
 p(11,-.27+dx,0);p(12,.27+dx,0);p(23,-.17,.85);p(24,.17,.85);p(0,dx,-.42);
 p(13,-.35+dx,.3);p(14,.35+dx,.3);
 let a=[-.34,.65,0],b=[.34,.65,0];
 if(kind==='jump')a=[-.3,-.55,0],b=[.3,-.55,0];
 if(kind==='one')a=[-.3,-.55,0];
 if(kind==='wide')a=[-.95,.04,0],b=[.95,.04,0],p(13,-.6,.05),p(14,.6,.05);
 if(kind==='cross')a=[.18,.33,0],b=[-.18,.33,0];
 if(kind==='attack')a=[-.28,.26,-.70];
 p(15,a[0]+dx,a[1],a[2]);p(16,b[0]+dx,b[1],b[2]);
 return {l,size,y:.5,x:.5,aspect:1};
};
function sample(s,kind,t,n=4,sz=.2,opt={autoMove:false}){return Array.from({length:n},(_,i)=>universalBodyGesture(s,pose(kind,sz),t+i*120,opt));}
test('both raised hands jump once, one raised hand cannot jump, release rearms',()=>{
 for(const size of [.09,.20,.34]){const s={};sample(s,'rest',0,4,size);assert.equal(sample(s,'one',480,5,size).some(g=>g.jump),false);assert.equal(sample(s,'jump',1200,9,size).filter(g=>g.jump).length,1);sample(s,'rest',2400,4,size);assert.equal(sample(s,'jump',3000,4,size).filter(g=>g.jump).length,1);}
});
test('lean is size-independent, stable neutral and reverse; automatic movement optional',()=>{
 for(const sz of [.09,.29]){const s={};assert.equal(sample(s,'rest',0,4,sz).at(-1).direction,0);assert.equal(sample(s,'left',500,6,sz).at(-1).direction,-1);assert.equal(sample(s,'right',1300,6,sz).at(-1).direction,1);assert.equal(sample(s,'rest',2200,8,sz).at(-1).direction,0);}
 assert.equal(sample({},'rest',0,4,.2,{autoMove:true}).at(-1).direction,1);
});
test('wide power triggers once, forward reach attacks, crossed arms toggle only once per hold',()=>{
 const s={};sample(s,'rest',0);assert.equal(sample(s,'wide',500,9).filter(g=>g.special).length,1);
 sample(s,'rest',1700);const shot=sample(s,'attack',2300,7);assert.ok(shot.some(g=>g.shoot));assert.ok(!shot.some(g=>g.special||g.jump));
 sample(s,'rest',3200);assert.equal(sample(s,'cross',3700,12).filter(g=>g.pause).length,1);sample(s,'rest',5400);assert.equal(sample(s,'cross',6000,9).filter(g=>g.pause).length,1);
});
test('after reacquisition, a still-raised pose cannot trigger jump',()=>{const s={};sample(s,'rest',0);resetUniversal(s);assert.ok(!sample(s,'jump',1000,8).some(g=>g.jump));sample(s,'rest',2100);assert.ok(sample(s,'jump',2700,4).some(g=>g.jump));});
test('four-player fixed wider lens, incremental zoom',()=>{assert.deepEqual([1,2,3,4].map(coopZoomForPlayers),[1,.85,.79,.73]);});
test('both stages have upgrade capsules, all robot classes and a boss-gated exit',()=>{
 for(const level of BLASTER_LEVELS){for(const n of [1,4]){const world=buildBlasterWorld(level,665,n);assert.ok(BLASTER_LENGTHS[level]>=22000);for(const kind of ['weapon','health','shield','life','power'])assert.ok(world.some(o=>o.kind===kind));for(const kind of ['rover','turret','drone','boss'])assert.ok(world.some(o=>o.robotKind===kind));assert.ok(!canFinishBlaster(world));const boss=world.find(o=>o.robotKind==='boss');assert.equal(bossPhase(boss),1);damageRobot(boss,boss.maxHp*.4);assert.equal(bossPhase(boss),2);damageRobot(boss,boss.maxHp*.4);assert.equal(bossPhase(boss),3);assert.equal(damageRobot(boss,1000),true);boss.hit=true;assert.equal(canFinishBlaster(world),true);}}
});
test('six weapons have separate behavior profiles and a three-way shot',()=>{assert.equal(WEAPONS.length,6);assert.equal(WEAPONS[2].spread.length,3);assert.ok(WEAPONS[3].pierce);assert.ok(WEAPONS[5].homing);assert.equal(new Set(WEAPONS.map(w=>w.name)).size,6);});
test('shared engine, automatic tutorial, boss check and no-touch progression wired into runtime',()=>{assert.match(game,/universalBodyGesture\(s,d,now/);assert.match(game,/beginGestureTutorial\(\)/);assert.match(game,/if\(tutorialRemaining>0\)\{tickTutorial\(dt\);return;/);assert.match(game,/canFinishBlaster\(objects\)/);assert.match(game,/if\(handsFree\)startGame\(\)/);assert.match(game,/setTimeout\(advance,5000\)/);});
