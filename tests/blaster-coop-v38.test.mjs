import test from 'node:test';
import assert from 'node:assert/strict';
import {BLASTER_LEVELS,buildBlasterWorld,blasterEnemyMotion,robotGeometry,claimBlasterCapsule,canFinishBlaster,damageRobot} from '../dist/blaster.js';
import {coopZoomForPlayers} from '../dist/co-op-camera.js';
for (const team of [2,3]) test(team+' players: power-ups, tougher boss, more enemy waves and zoom in every stage',()=>{
 for(const level of BLASTER_LEVELS){
  const single=buildBlasterWorld(level,665,1),world=buildBlasterWorld(level,665,team);
  assert.ok(world.filter(o=>o.robotKind).length>single.filter(o=>o.robotKind).length);
  const boss=world.find(o=>o.guardian),soloBoss=single.find(o=>o.guardian);
  assert.ok(boss.maxHp>soloBoss.maxHp);
  assert.ok(robotGeometry(boss).height>robotGeometry(soloBoss).height);
  assert.ok(robotGeometry(boss).height>230);
  assert.ok(coopZoomForPlayers(team)<coopZoomForPlayers(1));
  const capsule=world.find(o=>o.kind==='weapon');
  for(let i=0;i<team;i++){assert.equal(claimBlasterCapsule(capsule,i,team),true);assert.equal(claimBlasterCapsule(capsule,i,team),false);assert.equal(capsule.taken,i===team-1);}
  assert.equal(canFinishBlaster(world),false);assert.equal(damageRobot(boss,boss.maxHp),true);boss.hit=true;assert.equal(canFinishBlaster(world),true);
 }
});
test('spring enemies leap, land and squash without discontinuous teleporting',()=>{
 for(const kind of ['mini','rover','boss']){
  const o={base:1300,baseY:665,robotKind:kind};
  const samples=Array.from({length:600},(_,i)=>blasterEnemyMotion(o,i/60));
  assert.ok(Math.min(...samples.map(m=>m.y))<o.baseY-30);assert.ok(samples.some(m=>m.y===o.baseY));
  assert.ok(samples.some(m=>m.squash<.95));
  assert.ok(samples.every(m=>m.y<=o.baseY));
  assert.ok(samples.slice(1).every((m,i)=>Math.hypot(m.x-samples[i].x,m.y-samples[i].y)<15));
 }
});
test('turrets and wall boss stay grounded; scouts swoop',()=>{
 const o={base:1300,baseY:665,robotKind:'boss',wall:true};
 assert.equal(blasterEnemyMotion(o,10).y,665);
 const scout={...o,wall:false,flying:true,robotKind:'scout',baseY:440};
 assert.ok(Math.abs(blasterEnemyMotion(scout,10).y-blasterEnemyMotion(scout,11).y)>10);
});
