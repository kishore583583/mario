import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const s=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const names=runInNewContext(s.match(/const names=(\[[^\n]+\]);/)[1]);
const lengths=runInNewContext('('+s.match(/const levelLengths=(\{[^\n]+\});/)[1]+')');
const ability=s.slice(s.indexOf('function heroAbility(id)'),s.indexOf('// A held shooting sign'));
test('all 81 characters feature once in the full picker and new groups contain the new heroes',()=>{
 const body=s.slice(s.indexOf('const rosterGroups='),s.indexOf('const rosterTabs='));
 const ids=runInNewContext(body+'\nrosterGroups.flatMap(g=>g[1])');
 assert.equal(names.length,81);assert.equal(ids.length,81);assert.equal(new Set(ids).size,81);
 for(let i=0;i<names.length;i++)assert.ok(ids.includes(i),names[i]);
 assert.match(html,/id="rosterTabs"/);assert.match(s,/rosterFilter='New heroes'/);
});
test('twenty new character atlases provide distinct idle, walk and cast frames',()=>{
 const ctx={sprites:{storyHeroes:Array.from({length:80},(_,i)=>i+1)}};
 runInNewContext(s.slice(s.indexOf('function avatarSprite('),s.indexOf('// Crouch artwork')),ctx);
 for(let i=57;i<77;i++){
  const poses=[ctx.avatarSprite(i,'idle'),ctx.avatarSprite(i,'run',0),ctx.avatarSprite(i,'run',1),ctx.avatarSprite(i,'kick')];
  assert.equal(new Set(poses).size,4);assert.ok(poses.every(Boolean));
 }
 for(const f of ['fantasy-girls-a','fantasy-girls-b','adventure-boys-a','adventure-boys-b','extra-heroes','dino-landscape','toy-rides'])assert.ok(existsSync(new URL('../dist/assets/'+f+'.webp',import.meta.url)));
});
test('fourteen worlds have ride, rescue, animated surface, recharge and optional boss opportunities',()=>{
 const stage=s.slice(s.indexOf('const adventureWorlds='),s.indexOf('function caveWorld(){'));
 const gen=s.slice(s.indexOf('function world(){'),s.indexOf('const worldEnemyTypes='));
 const enemy=s.match(/const worldEnemyTypes=(\{[^\n]+\});/)[1];
 for(const [level,end] of Object.entries(lengths))for(const W of [400,1600,2500]){
  const ctx={settings:{level},worldEnd:end,W,ground:665,isFantasy:()=>!['meadow','winter','christmas','water','fire'].includes(level),isWater:()=>level==='water',isFire:()=>level==='fire',isWinter:()=>level==='winter',isChristmas:()=>level==='christmas',worldEnemyTypes:runInNewContext('('+enemy+')'),objects:[],gameTime:1};
  runInNewContext(gen+'\n'+stage,ctx);
  ctx.objects=ctx.stageChallenges(ctx.world(),level,end,665,W);
  for(const type of ['ride','pet','magic'])assert.ok(ctx.objects.some(o=>o.type===type),level+' '+type);
  const boss=ctx.objects.find(o=>o.guardian==='world');assert.equal(boss.hp,3);assert.ok(boss.name);assert.ok(boss.x<end);
  const moving=ctx.objects.filter(o=>o.motion);assert.ok(moving.length>=1,level+' moving');
  ctx.updatePlatforms();assert.ok(moving.some(o=>Math.abs(o.moveX)+Math.abs(o.moveY)>0));
  assert.ok(moving.every(o=>Math.abs(o.moveX)<=40&&Math.abs(o.moveY)<=36));
 }
 assert.match(html,/data-value="dino"/);assert.equal(lengths.dino,8600);
});
test('individual ride and rescue claims affect the intended player only',()=>{
 const ctx={players:[{id:0,stars:0,haste:0,shield:0,wings:0,magnet:0},{id:1,stars:0,haste:0,shield:0,wings:0,magnet:0}],score:0,$:()=>({}),impact(){},sound(){},say(){}};
 runInNewContext(s.slice(s.indexOf('function collect(o,p)'),s.indexOf('function hitBlock(o,p)')),ctx);
 const vehicle={type:'ride',ride:2,name:'Starship pod',x:100,y:600,claimed:[]};
 const pet={type:'pet',avatar:75,x:100,y:600,claimed:[]};
 ctx.collect(vehicle,ctx.players[0]);assert.equal(ctx.players[0].rideTime,10);assert.equal(ctx.players[0].rideKind,2);assert.equal(ctx.players[1].rideTime,undefined);assert.equal(vehicle.taken,false);
 ctx.collect(pet,ctx.players[0]);assert.equal(ctx.players[0].companion,75);assert.equal(ctx.players[1].companion,undefined);ctx.collect(pet,ctx.players[1]);assert.equal(pet.taken,true);
 assert.equal(ctx.score,15);
});
test('co-op combo is triggered once by two recent casts and clears an obstacle behind the caster',()=>{
 const p={id:1,avatar:69,x:100,y:665,face:1,bodyScale:1,heroCharge:3,heroAt:-10},q={id:0,avatar:70,x:60,y:665,heroAt:1.6,heroCharge:2};
 const block={x:-140,y:601,w:64,h:64,type:'kickbrick'};
 const ctx={players:[q,p],objects:[block],gameTime:2,bursts:[],snowballs:[],impact(){},say(){},sound(){},refreshPowerControls(){},enemyHeight:()=>73,freezeEnemy(){},defeatEnemy(){return true;},hitBlock(o){o.taken=true},isWater:()=>false};
 runInNewContext(ability,ctx);assert.equal(ctx.fireHeroPower(p),true);assert.equal(block.taken,true);assert.equal(p.comboAt,2);assert.equal(q.comboAt,1.6);
 ctx.gameTime=2.6;block.taken=false;ctx.fireHeroPower(p);assert.equal(block.taken,false);
});
