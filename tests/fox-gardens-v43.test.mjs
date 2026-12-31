import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,newPuzzle,route,neighbors,turnBridge,moveLift,arrive,position} from '../dist/games/fox/puzzle.mjs';
import {makeScene,getFit,screenPoint} from '../dist/games/fox/scene.mjs';
const walk=(s,target)=>{const path=route(s,target);assert.ok(path,'route to '+target);for(const next of path.slice(1))assert.equal(arrive(s,next),true);}
test('Rosewater path begins blocked, rotates, collects two seeds and reaches gate',()=>{
 const s=newPuzzle();assert.equal(route(s,'exit'),null);walk(s,'dock');assert.equal(turnBridge(s,'rose'),true);walk(s,'span');assert.equal(turnBridge(s,'rose'),false);walk(s,'exit');assert.equal(s.complete,true);assert.deepEqual(s.gems,['turn','garden']);
});
test('Moonmist requires low lift, sun bridge, high lift, moon bridge and both seeds',()=>{
 const s=newPuzzle(1);assert.equal(route(s,'exit'),null);turnBridge(s,'rose');walk(s,'lift');assert.equal(route(s,'garden'),null);assert.equal(position(s,'lift')[1],1);moveLift(s);assert.equal(position(s,'lift')[1],2.7);assert.equal(route(s,'garden'),null);turnBridge(s,'moon');walk(s,'exit');assert.equal(s.complete,true);assert.deepEqual(s.gems,['lift','garden']);
});
test('lift edges disconnect at the wrong height and changing a bridge cannot strand a player on its span',()=>{
 const s=newPuzzle(1);turnBridge(s,'rose');walk(s,'span');assert.equal(turnBridge(s,'rose'),false);moveLift(s);assert.ok(!neighbors(s).includes('lift'));moveLift(s);walk(s,'lift');moveLift(s);turnBridge(s,'moon');assert.ok(!neighbors(s).includes('span'));assert.ok(neighbors(s).includes('moon'));walk(s,'moon');assert.equal(turnBridge(s,'moon'),false);
});
test('cannot teleport, advance after completion or enter invalid nodes',()=>{
 const s=newPuzzle();assert.equal(route(s,'bogus'),null);assert.equal(arrive(s,'exit'),false);turnBridge(s,'rose');walk(s,'exit');assert.equal(arrive(s,'garden'),false);assert.equal(turnBridge(s,'rose'),false);
});
test('original procedural polygon scene is finite and fits phone and large TV',()=>{
 for(let i=0;i<2;i++){const s=newPuzzle(i),m=makeScene(s);assert.ok(m.triangles.length>2000);assert.ok(m.triangles.every(t=>t.p.every(p=>p.every(Number.isFinite))&&t.c.every(Number.isFinite)));
 for(const [w,h] of [[375,550],[1920,850],[844,300]]){const fit=getFit(m,w,h);for(const id of Object.keys(LEVELS[i].nodes)){const [x,y]=screenPoint(position(s,id),fit);assert.ok(x>=0&&x<=w&&y>=0&&y<=h,id+' visible');}}}
});
test('new dashboard card links the standalone fox game and retains existing game routes',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');for(const t of ['Birthday Adventure','Blaster Adventure','Turbo Kart Rally','Turbo Kart Classic','Family Bowling','Motion Soccer','Family Yoga Studio','Fox &amp; the Floating Gardens'])assert.ok(html.includes(t),t);assert.match(html,/games\/fox\/index\.html\?v=\d+/);
});
