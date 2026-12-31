import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cameraCaptureConstraints} from '../dist/tracking.js';
const root=new URL('../dist/games/animal-run/',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
test('front camera default and one Play action, with no setup or calibration gate',()=>{
 const page=read('index.html'),game=read('game.js');
 assert.match(page,/id="controlRow"/);assert.match(game,/mode=control.mode!==.touch./);
 assert.match(page,/id="go">Play<\/button>/);
 assert.doesNotMatch(page,/id="setup"|id="begin"|Recalibrate|Set up camera/);
 assert.match(page,/id="cam" muted autoplay playsinline webkit-playsinline/);
 assert.match(game,/if\(mode\)connectCamera\(own\)/);
 assert.ok(game.indexOf('if(mode)connectCamera(own)')<game.indexOf('const built=await build'));
 assert.match(game,/world=built;\$\('menu'\).hidden=true;start\(\)/);
 assert.match(game,/Camera unavailable · Touch works/);
});
test('uses the shared dashboard front-camera capture constraints, never intentionally switches rear',()=>{
 const camera=read('camera.js');
 assert.match(camera,/cameraCaptureConstraints.*from '\.\.\/\.\.\/tracking\.js/);
 assert.match(camera,/facingMode:\{exact:'user'\}/);
 assert.match(camera,/facingMode==='environment'/);
 assert.match(camera,/getTracks\(\)\.forEach\(t=>t.stop\(\)\)/);
 for(const n of [1,2,3,4])assert.equal(cameraCaptureConstraints(n).video.facingMode.ideal,'user');
});
