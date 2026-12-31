import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const lengths=runInNewContext('('+src.match(/const levelLengths=(\{[^\n]+\});/)[1]+')');
const names=runInNewContext(src.match(/const names=(\[[^\n]+\]);/)[1]);
const fn=src.slice(src.indexOf('function fantasyWorld(){'),src.indexOf('const worldEnemyTypes='));
const theme=src.slice(src.indexOf('const worldEnemyTypes='),src.indexOf('function addAdventureFeatures(o){'));
test('all four original V26 courses are short, distinct, selectable and populated',()=>{
 const signatures=[];for(const key of ['desert','safari','space','magic']){
  assert.ok(lengths[key]<10000);assert.match(html,new RegExp('data-value="'+key+'"'));
  assert.ok(existsSync(new URL('../dist/assets/'+key+'-landscape.webp',import.meta.url)));
  for(const W of [400,1600,2500]){
   const objects=runInNewContext(fn+'\nfantasyWorld()', {settings:{level:key},W,worldEnd:lengths[key],ground:665});
   for(const type of ['coin','star','food','magic','power','spring','enemy','gift'])assert.ok(objects.some(v=>v.type===type),key+' '+type);
   assert.ok(objects.some(v=>['platform','cloud'].includes(v.type)));
   assert.ok(objects.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x<lengths[key]));
   assert.ok(objects.some(v=>v.type==='gift'&&v.x===lengths[key]-160));
   if(W===1600)signatures.push(JSON.stringify(objects.filter(v=>v.type==='platform'||v.type==='cloud').slice(0,5)));
  }
 }assert.equal(new Set(signatures).size,4);
});
test('each non-racing world has its own distinct primary creature and safe extra patrols',()=>{
 const groundTypes=[];for(const key of Object.keys(lengths).filter(k=>k!=='race')){
  const ctx={level:key,end:lengths[key],objects:[{type:'enemy',x:850},{type:'enemy',x:1080,flying:true},{type:'enemy',x:1650,guardian:'snow'}]};
  const o=runInNewContext(theme+'\nthemeEnemies(objects,level,end,1600,665)',ctx);
  groundTypes.push(o[0].themeEnemy);assert.equal(o.find(v=>v.guardian).themeEnemy,undefined);
  assert.ok(o.every(v=>v.x<lengths[key]));assert.ok(o.length>3);
 }assert.equal(new Set(groundTypes).size,13);
});
test('every new creature and legacy guardian has a selectable sprite and working power',()=>{
 assert.equal(names.length,81);const av=src.slice(src.indexOf('function avatarSprite('),src.indexOf('// Crouch artwork'));
 const ability=src.slice(src.indexOf('function heroAbility(id)'),src.indexOf('function fireHeroPower(p)'));
 const ctx={sprites:{guestHeroes:Array.from({length:136},(_,i)=>i+1),worldCreatures:Array.from({length:16},(_,i)=>i+1),giants:[1,2,3,4,5,6,7,8],dynamic:[1,2,3,4]}};
 runInNewContext(av+'\n'+ability,ctx);
 for(let id=31;id<57;id++){
  for(const pose of ['idle','run','jump','kick'])assert.ok(ctx.avatarSprite(id,pose,1),names[id]+' '+pose);
  assert.ok(ctx.heroAbility(id).name);
 }
 assert.match(src,/Array.from\(\{length:16\},\(_,id\)=>35\+id\)/);
});
