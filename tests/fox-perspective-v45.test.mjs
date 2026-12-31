import {test} from 'node:test';import assert from 'node:assert/strict';
import {LEVELS,newPuzzle,route,arrive,turnBridge,moveLift,setView,opticalFocus,neighbors} from '../dist/games/fox/puzzle.mjs';
import {gapBetween,isOpticalJoin,DEFAULT_VIEW} from '../dist/games/fox/perspective.mjs';
import {makeScene,getFit,screenPoint} from '../dist/games/fox/scene.mjs';
import {zoomAt,pinchMetrics,applyZoom,ZOOM_MAX,ZOOM_MIN} from '../dist/games/fox/zoom.mjs';
const walk=(s,n)=>{const r=route(s,n);assert.ok(r,'Missing route: '+n);for(const id of r.slice(1))assert.ok(arrive(s,id),'Arrival failed: '+id)};
function aim(s,i){const seam=LEVELS[s.index].seams[i];assert.ok(setView(s,seam.yaw,seam.pitch).includes(seam));assert.ok(opticalFocus(s)?.open||s.crossed.includes(seam.id));return seam;}
test('seven worlds and all nine optical joins are exact projected intersections, not latched bridges',()=>{
 assert.equal(LEVELS.length,7);assert.equal(LEVELS.slice(4).reduce((n,l)=>n+l.seams.length,0),9);
 for(const L of LEVELS.slice(4))for(const seam of L.seams){const a=L.nodes[seam.a],b=L.nodes[seam.b];assert.ok(Math.hypot(...a.map((x,i)=>x-b[i]))>2);assert.ok(gapBetween(a,b,seam)<1e-8);assert.ok(isOpticalJoin(L,seam,seam));assert.ok(!isOpticalJoin(L,seam,{yaw:seam.yaw+.45,pitch:seam.pitch}));}
});
test('Amaravati requires side garden seeds and two temporary optical connections',()=>{
 const s=newPuzzle(4);assert.equal(route(s,'sunB'),null);walk(s,'lotus');walk(s,'sunA');assert.equal(arrive(s,'sunB'),false);aim(s,0);walk(s,'sunB');setView(s,Math.PI/4,.57);assert.equal(route(s,'court'),null);walk(s,'upperCourt');aim(s,1);walk(s,'exit');assert.ok(s.complete);assert.deepEqual(s.crossed,['sun','star']);assert.equal(s.gems.length,3);
});
test('Chandra maze requires three different views plus a physically rotated bridge',()=>{
 const s=newPuzzle(5);walk(s,'moonPool');aim(s,0);walk(s,'dock');assert.equal(route(s,'middle'),null);assert.ok(turnBridge(s,'rose'));walk(s,'middle');aim(s,1);walk(s,'archive');aim(s,2);walk(s,'exit');assert.ok(s.complete);assert.equal(s.gems.length,4);assert.equal(s.crossed.length,3);
});
test('Meru requires four different joins, both lift floors, vertical tilt and six seeds',()=>{
 const s=newPuzzle(6);walk(s,'flower');aim(s,0);walk(s,'dock');walk(s,'lift');assert.equal(route(s,'upperCourt'),null);assert.ok(moveLift(s));assert.ok(!neighbors(s).includes('dock'));walk(s,'upperCourt');aim(s,1);walk(s,'sunCourt');aim(s,2);walk(s,'garden');aim(s,3);walk(s,'exit');assert.ok(s.complete);assert.equal(s.gems.length,6);assert.equal(s.crossed.length,4);
});
test('pinch zoom retains the focal point and midpoint pan, clamps, resets and works with 3D projection',()=>{
 const z={zoom:1,panX:0,panY:0};const start=pinchMetrics([100,100],[200,100]),end=pinchMetrics([80,130],[260,130]);assert.equal(start.distance,100);assert.equal(end.distance,180);
 const next=zoomAt(z,end.distance/start.distance,start.mid,end.mid,400,600);assert.equal(next.zoom,1.8);
 const fit={u:0,v:0,k:50,w:400,h:600,camera:DEFAULT_VIEW},p=[0,0,0],old=screenPoint(p,fit),xf=applyZoom(fit,next),now=screenPoint(p,xf);
 assert.ok(Math.abs(now[0]-(end.mid[0]+(old[0]-start.mid[0])*1.8))<1e-8);assert.ok(Math.abs(now[1]-(end.mid[1]+(old[1]-start.mid[1])*1.8))<1e-8);
 assert.equal(zoomAt(z,100,start.mid,end.mid,400,600).zoom,ZOOM_MAX);assert.equal(zoomAt(z,.0001,start.mid,end.mid,400,600).zoom,ZOOM_MIN);
});
test('three larger labyrinths render finite original geometry and all nodes fit phone / TV across rotations',()=>{
 for(let i=4;i<7;i++){let s=newPuzzle(i),L=LEVELS[i],m=makeScene(s);assert.ok(m.staticData?.length>5000);assert.ok(m.triangles.every(t=>t.p.every(p=>p.every(Number.isFinite))));
 for(const seam of L.seams){const fit=getFit(m,390,620,.87,seam);const a=screenPoint(L.nodes[seam.a],fit),b=screenPoint(L.nodes[seam.b],fit);assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6);}
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const fit=getFit(m,1920,900,.90,{yaw,pitch:.57});for(const p of Object.values(L.nodes)){const [x,y]=screenPoint(p,fit);assert.ok(x>=0&&x<=1920&&y>=0&&y<=900);}}}
});
