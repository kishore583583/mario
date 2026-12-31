import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCENERY_PROFILES,sceneryProfile,scenerySize,calmScenery} from '../dist/scenery.js';
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
test('every illustrated world has a tinted background and busy blaster worlds get stronger separation',()=>{
 for(const key of ['winter','christmas','water','fire','cavern','palace','jungle','candy','race','desert','safari','space','magic','dino','assault','fortress','foundry','citadel']){
  const p=SCENERY_PROFILES[key];assert.ok(p);assert.ok(p.bottom>p.top);assert.ok(p.height>=145&&p.height<=220);assert.match(p.tint,/^#[0-9a-f]{6}$/);
 }
 assert.ok(sceneryProfile('foundry').bottom>.5);
 assert.ok(sceneryProfile('citadel').height<sceneryProfile('winter').height);
});
test('quiet art is cached, preserves aspect ratio, never mutates original artwork, and reuses no frame filters',()=>{
 let created=0,draws=0,stops=[];
 const canvasFactory=()=>{created++;return {getContext(){return {drawImage(){draws++},createLinearGradient(){return {addColorStop(...s){stops.push(s)}}},fillRect(){}}}}};
 const source={width:1920,height:1080};
 const a=calmScenery(source,'foundry',canvasFactory),b=calmScenery(source,'foundry',canvasFactory);
 assert.equal(a,b);assert.equal(created,1);assert.equal(draws,1);assert.equal(a.height,145);assert.ok(Math.abs(a.width/a.height-1920/1080)<.01);
 assert.deepEqual(source,{width:1920,height:1080});assert.equal(stops.length,3);assert.match(stops[2][1],/^#[0-9a-f]{8}$/);
 assert.notEqual(calmScenery(source,'winter',canvasFactory),a);
 assert.equal(calmScenery(undefined,'winter',canvasFactory),undefined);
 assert.deepEqual(scenerySize(150,100,180),{width:150,height:100});
});
test('the visual treatment is confined to scenery and keeps foreground gameplay rendering separate',()=>{
 const render=game.slice(game.indexOf('function render(){'),game.indexOf('let renderFps'));
 assert.ok(render.indexOf('background();')<render.indexOf('drawObj(o)'));
 assert.ok(render.indexOf('drawHero(p)')<render.indexOf('drawBlasterShots()'));
 assert.equal((game.match(/calmScenery\(/g)||[]).length,4);
 assert.match(game,/sized\(station,x,baseY\+5,Math.min\(175,drawGround\*\.27\),\.30\)/);
});
