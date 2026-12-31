import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const src=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const lengths=runInNewContext(src.match(/const levelLengths=(\{[^\n]+\});/)[1].replace(/^/, '(')+')');
const body=src.slice(src.indexOf('function fantasyWorld(){'),src.indexOf('function addAdventureFeatures(o){'));
test('five established worlds are exactly 20% shorter and four new worlds are selectable',()=>{
 for(const [key,old] of Object.entries({meadow:22000,winter:14800,christmas:12800,water:12600,fire:13800})) assert.equal(lengths[key],old*.8);
 assert.equal(Object.keys(lengths).length,14);
 for(const key of ['palace','jungle','candy','race']){
  assert.match(html,new RegExp('data-value="'+key+'"'));
  assert.ok(existsSync(new URL('../dist/assets/'+key+'-landscape.webp',import.meta.url)));
  assert.ok(lengths[key]<=9800);
 }
});
test('all four courses have grounded paths, collectible powers, optional jumps and a final reward',()=>{
 for(const key of ['palace','jungle','candy','race'])for(const W of [375,1600,2500]){
  const ctx={settings:{level:key},W,ground:665,worldEnd:lengths[key]};
  const objects=runInNewContext(body+'\nfantasyWorld()',ctx);
  for(const type of ['coin','star','magic','food','power','enemy','platform','spring','gift'])assert.ok(objects.some(o=>o.type===type),key+' has '+type);
  assert.ok(objects.every(o=>o.x>0&&o.x<lengths[key]&&Number.isFinite(o.y)));
  assert.ok(objects.every((o,i)=>!i||o.x>=objects[i-1].x));
  assert.ok(objects.some(o=>o.type==='gift'&&o.x===lengths[key]-160));
  assert.equal(objects.some(o=>o.racer),key==='race');
 }
});
test('one player and auto-run default with explicit manual override',()=>{
 assert.match(src,/settings=\{level:'meadow',players:1,/);assert.match(src,/autoRun:'on'/);
 assert.match(html,/data-value="1" class="selected" aria-pressed="true"/);
 assert.match(html,/data-value="on" class="selected" aria-pressed="true">Auto-run/);
 assert.match(html,/data-value="off" aria-pressed="false">Manual/);
});
