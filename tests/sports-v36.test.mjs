import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {SPORTS,loadSport,sportTutorial} from '../dist/games/hub.js';
import {createGame as kart} from '../dist/games/kart/index.js';
import {createGame as bowl} from '../dist/games/bowling/index.js';
import {createGame as soccer} from '../dist/games/soccer/index.js';
import {universalBodyGesture} from '../dist/universal-gestures.js';
const roster=Array.from({length:4},(_,i)=>({id:i,avatar:[16,17,12,4][i]}));const inputs=(n=4)=>Array.from({length:n},()=>({active:true,direction:0}));
function run(g,seconds,input=inputs()){for(let i=0;i<Math.round(seconds*60);i++)g.step(1/60,input);}
test('three independent lazy game modules, six action tutorial cards and dedicated art exist',async()=>{
 assert.equal(Object.keys(SPORTS).length,3);for(const [level,s] of Object.entries(SPORTS)){assert.ok((await loadSport(level)).createGame);assert.equal(sportTutorial(level,'camera').length,6);assert.ok(existsSync(new URL('../dist/games/'+s.game+'/card.webp',import.meta.url)));}
 const src=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');assert.match(src,/await loadSport\(selected\)/);assert.match(src,/autoMove:!isSport\(\)/);assert.match(src,/sportSession.step\(dt,inputs\)/);
});
test('kart supports independently steered bodies with real finite turbo, brakes and finish',()=>{
 const g=kart(roster);const steer=inputs();steer[0].direction=1;steer[1].direction=-1;run(g,.6,steer);assert.ok(g.actors[0].body.position.x>-3);assert.ok(g.actors[1].body.position.x<-1);
 assert.equal(g.action(2,'primary'),true);assert.equal(g.action(2,'primary'),false);run(g,.8);assert.ok(g.actors[2].speed>g.actors[3].speed);
 const slow=inputs();slow[0].brake=true;run(g,1,slow);assert.ok(g.actors[0].speed<g.actors[3].speed);run(g,65);assert.equal(g.status().done,true);assert.equal(g.status().results.length,4);
});
test('bowling ball collides with pins and awards pins, locks other players and advances turns',()=>{
 const g=bowl(roster.slice(0,2));assert.equal(g.action(1,'primary'),false);assert.equal(g.action(0,'primary'),true);assert.equal(g.action(0,'primary'),false);run(g,5,inputs(2));const s=g.status();assert.ok(s.score>0,'ball must knock down pins');assert.ok(s.players[0].stat.includes('pins'));
 if(s.caption.includes('P1')){assert.equal(g.action(0,'special'),true);run(g,5,inputs(2));}assert.match(g.status().caption,/P2/);
 for(let i=0;i<14&&!g.status().done;i++){const active=g.status().caption.includes('P2')?1:0;g.action(active,'special');run(g,5,inputs(2));}assert.equal(g.status().done,true);
});
test('soccer supports simultaneous shots and goal counts; match finishes at 60 seconds',()=>{
 const g=soccer(roster.slice(0,2));const aim=inputs(2);aim[0].direction=-1;aim[1].direction=1;run(g,.62,aim);assert.equal(g.action(0,'primary'),true);assert.equal(g.action(1,'special'),true);assert.equal(g.action(0,'primary'),false);run(g,2.7,inputs(2));assert.ok(g.status().score>=1);assert.equal(g.players[0].attempts,1);assert.equal(g.players[1].attempts,1);run(g,60,inputs(2));assert.equal(g.status().done,true);
});
test('all sport modules accept neutral or missing tracking without phantom action',()=>{
 for(const create of [kart,bowl,soccer]){const g=create(roster);run(g,1,roster.map(()=>({active:false,direction:1})));assert.equal(g.status().score,0);}
});
test('shared normalized hand raise triggers kart action using actual physics',()=>{
 const g=kart(roster.slice(0,1));const slot={},size=.16;
 const frame=(raise=false)=>{const l=[];const p=(i,x,y)=>l[i]={x:.5+x*size,y:.32+y*size,z:0,visibility:1};p(11,-.25,0);p(12,.25,0);p(23,-.16,.85);p(24,.16,.85);p(15,-.45,raise?-.6:.65);p(16,.45,raise?-.6:.65);return {l,size,x:.5,y:.48,aspect:1};};
 for(let i=0;i<5;i++)universalBodyGesture(slot,frame(),i*120,{autoMove:false});
 let actions=0;for(let i=0;i<8;i++){const m=universalBodyGesture(slot,frame(true),600+i*120,{autoMove:false});if(m.jump&&g.action(0,'primary'))actions++;run(g,.12,inputs(1));}assert.equal(actions,1);assert.ok(g.actors[0].boostAt>=0);
});
test('sport cards stay small and actual physics assets are deferred by the manifest',()=>{
 const hub=readFileSync(new URL('../dist/games/hub.js',import.meta.url),'utf8');assert.doesNotMatch(hub,/^import\s+.*cannon-es/m);
 for(const i of [0,1,2,3])assert.ok(existsSync(new URL('../dist/games/kart/kart-'+i+'.webp',import.meta.url)));
 assert.ok(existsSync(new URL('../dist/games/common/CANNON-LICENSE.txt',import.meta.url)));
});
test('tutorial follows wall time and waits for tracking readiness',async()=>{
 const {runInNewContext}=await import('node:vm');const src=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8'),fn=src.slice(src.indexOf('function tickTutorial('),src.indexOf('const weaponThumbnails'));
 let t=1000;const els={classList:{add(){}},textContent:''};
 const mock={performance:{now:()=>t},tutorialRemaining:5,tutorialWallAt:t,tutorialWasReady:false,tutorialLabel:'',settings:{mode:'camera',players:1},registered:false,slots:[{present:true,controlReady:true}],players:[{}],motionMode:'pose',$:()=>els,clearManualInput(){},sound(){}};
 runInNewContext(fn,mock);t=5000;mock.tickTutorial(.01);assert.equal(mock.tutorialRemaining,5);
 mock.registered=true;t=6000;mock.tickTutorial(.01);assert.equal(mock.tutorialRemaining,5);
 t=8500;mock.tickTutorial(.01);assert.equal(mock.tutorialRemaining,2.5);
 t=11000;mock.tickTutorial(.01);assert.equal(mock.tutorialRemaining,0);
});
