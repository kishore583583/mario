import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {ACTION_HERO_IDS,ACTION_POSES,actionPoseSlot,actionEnemySlot,blasterVisualPose} from '../dist/action-art.js';
const s=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
test('each of four action heroes has eight unique integrated weapon pose cells',()=>{
 const cells=ACTION_HERO_IDS.flatMap(id=>['idle','run','run','shoot','jump','crouch','special','win'].map((p,n)=>actionPoseSlot(id,p,n===2?1:0)));
 assert.equal(ACTION_POSES.length,8);assert.equal(new Set(cells).size,32);assert.equal(Math.min(...cells),0);assert.equal(Math.max(...cells),31);
});
test('auto-fire maintains running animation and jump and crouch override shooting',()=>{
 assert.equal(blasterVisualPose({walking:true,firing:true}),'run');
 assert.equal(blasterVisualPose({air:true,firing:true}),'jump');
 assert.equal(blasterVisualPose({crouching:true,firing:true}),'crouch');
 assert.equal(blasterVisualPose({casting:true,walking:true}),'special');
 assert.equal(blasterVisualPose({firing:true}),'shoot');
});
test('both campaigns have distinct dimensional robot assets and new graphics are present',()=>{
 const slots=[false,true].flatMap(ice=>['rover','drone','turret','boss'].map(k=>actionEnemySlot(k,ice)));
 assert.equal(new Set(slots).size,8);
 for(const f of ['squad-a','squad-b','robot-art','world-art','props-art','jungle-card','fortress-card'])assert.ok(existsSync(new URL('../dist/assets/blaster-'+f+'.webp',import.meta.url)));
 assert.match(s,/blaster:ACTION_HERO_IDS.slice\(\)/);
 assert.match(s,/previous!==settings.game/);
 assert.match(s,/grip\?\.x/);
});
