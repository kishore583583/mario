import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const names=runInNewContext(source.match(/const names=(\[[^\n]+\]);/)[1]);
const body=source.slice(source.indexOf('function heroAbility(id)'),source.indexOf('function fireHeroPower(p)'));
test('seven original new heroes have distinct power names and appropriate action types',()=>{
 assert.equal(names.length,81);assert.match(names[24],/Luma Beat/);assert.match(names[27],/Atlas Spark/);assert.match(names[28],/Granite Grove/);
 const abilities=runInNewContext(body+'\nArray.from({length:7},(_,i)=>heroAbility(24+i))');
 assert.equal(new Set(abilities.map(a=>a.name)).size,7);
 assert.ok(abilities.every(a=>/^#[a-f0-9]{6}$/i.test(a.color)));
 assert.equal(abilities[4].area,true);assert.equal(abilities[5].freeze,true);
});
test('new sprite sheets follow the established eight pose offset contract',()=>{
 const mock={guestHeroes:Array.from({length:104},(_,i)=>i)};
 const fn=source.slice(source.indexOf('function avatarSprite('),source.indexOf('// Crouch artwork'));
 const ctx={sprites:mock};runInNewContext(fn,ctx);
 for(let id=24;id<31;id++){
  const off=(id-18)*8;assert.equal(ctx.avatarSprite(id,'idle'),off);
  for(let i=0;i<4;i++)assert.equal(ctx.avatarSprite(id,'run',i),off+1+i);
  assert.equal(ctx.avatarSprite(id,'jump'),off+5);assert.equal(ctx.avatarSprite(id,'kick'),off+7);
 }
 assert.match(source,/\['pop-duo','pop-tech','cosmic-giant'\].flatMap\(key=>sliceAtlas\(ASSET\[key\],4,4/);
});
