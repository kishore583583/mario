import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,newPuzzle,route,neighbors,turnBridge,moveLift,arrive,position,alignView,alignmentScore} from '../dist/games/fox/puzzle.mjs';
import {makeScene,getFit,screenPoint,projection,DEFAULT_CAMERA} from '../dist/games/fox/scene.mjs';
const walk=(state,target)=>{const p=route(state,target);assert.ok(p,target);for(const n of p.slice(1))assert.ok(arrive(state,n));};
test('four worlds preserve original fox puzzles, Indraloka requires real camera alignment',()=>{
 assert.ok(LEVELS.length>=4);const s=newPuzzle(2);assert.equal(route(s,'landing'),null);turnBridge(s,'moon');assert.equal(route(s,'exit'),null);assert.equal(alignView(s,DEFAULT_CAMERA.yaw,DEFAULT_CAMERA.pitch),false);assert.equal(alignView(s,0,.9),false);assert.equal(alignView(s,0,.57),true);assert.ok(route(s,'exit'));walk(s,'exit');assert.ok(s.complete);assert.equal(s.gems.length,2);
});
test('Lotus Lake requires golden bridge, high lift and celestial alignment; no jump across an absent bridge',()=>{
 const s=newPuzzle(3);assert.equal(route(s,'lift'),null);turnBridge(s,'rose');walk(s,'lift');assert.equal(route(s,'garden'),null);assert.ok(alignView(s,Math.PI/2,.57));assert.equal(route(s,'exit'),null);moveLift(s);assert.equal(position(s,'lift')[1],2.85);walk(s,'exit');assert.ok(s.complete);
});
test('halos truly overlap at target camera rotation, not a fake button',()=>{
 for(const i of [2,3]){const s=newPuzzle(i),L=LEVELS[i],a=L.alignment,p=a.points.map(v=>projection(v,a));assert.ok(Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])<.04);assert.ok(alignmentScore(s,a.yaw,a.pitch)>.99);assert.equal(alignView(s,a.yaw+.3,a.pitch),false);assert.equal(alignView(s,a.yaw,a.pitch),true);}
});
test('3D orbit preserves geometry, keeps all walkable targets within TV and phone view for all animals',()=>{
 for(let i=0;i<4;i++){for(const animal of ['fox','elephant','cow']){const s=newPuzzle(i),mesh=makeScene(s,{animal,walking:true},1.5);assert.ok(mesh.triangles.length>2000);assert.ok(mesh.triangles.every(t=>t.c.every(Number.isFinite)&&t.p.every(p=>p.every(Number.isFinite))));
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const [w,h] of [[390,600],[1920,850]]){const fit=getFit(mesh,w,h,.88,{yaw,pitch:.57});for(const id of Object.keys(LEVELS[i].nodes)){const [x,y]=screenPoint(position(s,id),fit);assert.ok(x>=0&&x<=w&&y>=0&&y<=h,animal+': '+id);}}}}
});
test('direct drag controls, 4 worlds, animal selector and camera controls are wired',()=>{
 const html=readFileSync(new URL('../dist/games/fox/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../dist/games/fox/game.mjs',import.meta.url),'utf8');
 for(const s of ['value="elephant"','value="cow"','data-level="3"','orbitLeft','orbitRight','id="handles"'])assert.ok(html.includes(s));
 for(const s of ['pointerdown','pointermove','pointerup','pointercancel','setPointerCapture','angleView[drag.id]','liftView=drag.from','rotateView(drag.yaw','alignView(state,camera.yaw'])assert.ok(js.includes(s),s);
});

test('lift fallback click sends a numerical lift height instead of a DOM event',()=>{const js=readFileSync(new URL('../dist/games/fox/game.mjs',import.meta.url),'utf8');assert.ok(js.includes("addEventListener('click',()=>elevate())"));assert.ok(js.includes('if(!Number.isFinite(from))from=liftView'));});
