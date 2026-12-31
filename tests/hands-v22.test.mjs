import test from 'node:test';
import assert from 'node:assert/strict';
import {handControl} from '../dist/tracking.js';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const sign=(shape,reach,extended=0,facing=1)=>({shape,reach,extended,facing,face:facing*.65});
const curl=sign('duck',[.18,.20,.15,.05]),three=sign('shoot',[.72,.78,.67,.05],3),two=sign('leap',[.72,.78,.05,.05],2),open=sign('forward',[.8,.8,.8,.8],4);
test('quick three-finger wiggle jumps on release, never fires a power',()=>{
 const s={};handControl(s,curl,10);handControl(s,curl,110);
 const peak=handControl(s,three,210);assert.equal(peak.jump,false);assert.equal(peak.shoot,false);
 const release=handControl(s,curl,310);assert.equal(release.jump,true);assert.equal(release.shoot,false);assert.equal(release.duck,false);
});
test('held three fingers fires at controlled intervals, never jumps even after extending from a fist',()=>{
 const s={};handControl(s,curl,10);handControl(s,curl,110);
 assert.equal(handControl(s,three,210).jump,false);
 assert.equal(handControl(s,three,310).shoot,false);
 const shot=handControl(s,three,640);assert.equal(shot.shoot,true);assert.equal(shot.jump,false);assert.equal(shot.shootDirection,1);
 assert.equal(handControl(s,three,800).shoot,false);
 assert.equal(handControl(s,three,1160).shoot,true);
 assert.equal(handControl(s,curl,1260).jump,false);
 assert.equal(handControl(s,null,1360).shoot,false);
});
test('two fingers are a single high leap, not a small flick or shooter',()=>{
 const s={};handControl(s,open,10);handControl(s,open,110);
 handControl(s,two,210);const leap=handControl(s,two,310);assert.equal(leap.leap,true);assert.equal(leap.jump,false);assert.equal(leap.shoot,false);
 assert.equal(handControl(s,two,900).leap,false);
});
test('shooting calls hero or snow power without kicking and respects pause/duck',()=>{
 const source=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function shootHandPower('),source.indexOf('function kick(i)'));
 const p={duck:true,duckInput:false,duckUntil:-1,cameraDuck:false,face:1};let hero=0,snow=0;
 const ctx={state:'playing',paused:false,autoHold:false,tutorialRemaining:0,isSport:()=>false,isBlaster:()=>false,players:[p],gameTime:1,fireHeroPower(){hero++;return hero===1;},throwSnowball(){snow++;return true;}};
 runInNewContext(fn,ctx);assert.equal(ctx.shootHandPower(0,-1),true);assert.equal(p.face,-1);assert.equal(p.duck,false);assert.equal(snow,0);
 assert.equal(ctx.shootHandPower(0,1),true);assert.equal(snow,1);ctx.paused=true;assert.equal(ctx.shootHandPower(0,1),false);assert.equal(hero,2);
});
