import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const s=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const code=s.slice(s.indexOf('function heroAbility(id)'),s.indexOf('// A held shooting sign'));
const hits=()=>[120,190,260].map((x,i)=>({x,y:605,w:64,h:60,type:'kickbrick'}));
function scenario(id,objects=hits()){
 const p={id:0,avatar:id,x:0,y:665,face:1,bodyScale:1,heroCharge:3,heroAt:-10,haste:0,shield:0,wings:0,magnet:0};
 const ctx={gameTime:1,objects,players:[p],bursts:[],snowballs:[],impact(){},say(){},sound(){},refreshPowerControls(){},isWater:()=>false,enemyHeight:()=>73,freezeEnemy(o){o.frozen=true;},defeatEnemy(o){o.hit=true;return true;},hitBlock(o){o.taken=true;},ground:665,W:1600,cameraX:0,visibleWorldWidth:()=>1600,snowPuff(){}};
 runInNewContext(code+'\n'+s.slice(s.indexOf('function updateSnowballs(dt)'),s.indexOf('function update(dt)')),ctx);
 return {ctx,p};
}
test('81 unique powers have distinct names, budgets and visual families',()=>{
 const {ctx}=scenario(0);const all=Array.from({length:81},(_,i)=>ctx.heroAbility(i));
 assert.equal(new Set(all.map(a=>a.name)).size,81);
 assert.ok(new Set(all.map(a=>a.style)).size>=15);
 for(const a of all){assert.match(a.color,/^#[0-9a-f]{6}$/i);assert.ok(a.area||a.beam||a.pierce>=2);assert.ok(a.area?a.radius>=200:a.beam?a.range>=300:a.speed>500);}
 assert.match(s,/heroCharge:3/);assert.match(s,/p.heroCharge\+\+;refreshPowerControls/);
});
test('every playable character can damage obstacles with its starting skill',()=>{
 for(let id=0;id<81;id++){
  const objs=hits(),{ctx,p}=scenario(id,objs);
  assert.equal(ctx.fireHeroPower(p),true,'fire '+id);assert.equal(p.heroCharge,2);
  assert.equal(ctx.fireHeroPower(p),false,'cooldown '+id);
  for(let i=0;i<45;i++)ctx.updateSnowballs(1/30);
  assert.ok(objs.filter(o=>o.taken).length>=2,'wall chain '+id);
 }
});
test('armored beam and guardian stomp clear multiple bricks and reward score via hitBlock',()=>{
 for(const id of [27,28,52]){
  const objs=hits(),{ctx,p}=scenario(id,objs);ctx.fireHeroPower(p);
  assert.ok(objs.every(o=>o.taken));assert.ok(ctx.bursts.length>0||ctx.heroAbility(id).area);
 }
});
test('ice powers freeze, shields last and bounce/dash alter existing power timers',()=>{
 const foe={type:'enemy',x:165,y:665};const frost=scenario(31,[foe]);frost.ctx.fireHeroPower(frost.p);
 for(let i=0;i<30;i++)frost.ctx.updateSnowballs(1/30);
 assert.ok(foe.frozen&&foe.hit);
 for(const [id,key] of [[34,'shield'],[53,'wings'],[54,'haste']]){const {ctx,p}=scenario(id);ctx.fireHeroPower(p);assert.ok(p[key]>0);}
});
test('all eight fantasy worlds use a separate platform, upper landing and floor tile',()=>{
 const mock={sprites:{},ASSET:{'world-surfaces-a':1,'world-surfaces-b':2},surfaceAtlas(im){return Array.from({length:4},(_,i)=>Array.from({length:3},(_,j)=>''+im+i+j));}};
 const init=s.slice(s.indexOf('function initWorldSurfaces()'),s.indexOf('function drawFantasyPlatform('));
 runInNewContext(init+'\ninitWorldSurfaces()',mock);
 const keys=['palace','jungle','candy','race','desert','safari','space','magic'];
 const atlas=keys.flatMap(k=>['platform','cloud','ground'].map(kind=>mock.fantasySurface(k,kind)));
 assert.equal(new Set(atlas).size,24);assert.ok(atlas.every(Boolean));
 for(const file of ['world-surfaces-a','world-surfaces-b'])assert.ok(existsSync(new URL('../dist/assets/'+file+'.webp',import.meta.url)));
 assert.match(s,/if\(isFantasy\(\)&&drawFantasyPlatform\(o,x\)\)return/);
 assert.match(s,/floorTile&&!isRace\(\)/); // Keep the road markings.
});
test('each short fantasy course has a low, jumpable and breakable wall challenge',()=>{
 const gen=s.slice(s.indexOf('function fantasyWorld(){'),s.indexOf('const worldEnemyTypes='));
 const lengths=runInNewContext('('+s.match(/const levelLengths=(\{[^\n]+\});/)[1]+')');
 for(const level of ['palace','jungle','candy','race','desert','safari','space','magic'])for(const W of [400,1600,2500]){
  const objects=runInNewContext(gen+'\nfantasyWorld()', {settings:{level},W,worldEnd:lengths[level],ground:665});
  const walls=objects.filter(v=>v.type==='kickbrick');
  assert.ok(walls.length>=3,level+': '+W);
  assert.ok(walls.every(v=>v.h<=68&&v.reward===false));
 }
});
