import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {faceSignal,faceControl} from '../dist/face-controls.js';
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
test('face tap jumps once; paused, missing, tutorial and other modes are ignored',()=>{
 const code=game.slice(game.indexOf('function faceTapJump(){'),game.indexOf("if('PointerEvent' in window){",game.indexOf('function faceTapJump(){')));
 let calls=0;
 const ctx={faceMode:()=>true,state:'playing',paused:false,autoHold:false,tutorialRemaining:0,jump(i,assist,type){assert.equal(i,0);assert.equal(assist,false);assert.equal(type,'normal');calls++}};
 runInNewContext(code,ctx);
 assert.equal(ctx.faceTapJump(),true);assert.equal(calls,1);
 for(const [k,v] of [['paused',true],['autoHold',true],['tutorialRemaining',5],['state','setup']]){
  const old=ctx[k];ctx[k]=v;assert.equal(ctx.faceTapJump(),false);ctx[k]=old;
 }
 ctx.faceMode=()=>false;assert.equal(ctx.faceTapJump(),false);assert.equal(calls,1);
 assert.match(game,/canvas\.addEventListener\('pointerdown'/);
 assert.match(game,/\$\('#faceJump'\)\.addEventListener\('click',faceTapJump\)/);
 assert.match(html,/id="faceJump"/);
 assert.match(game,/\['☝','Tap screen'/);
 assert.doesNotMatch(game,/Open mouth:/);
});
test('face tracking no longer depends on jaw scores',()=>{
 const l=[];l[33]={x:.35,y:.4};l[263]={x:.65,y:.46};l[1]={x:.5,y:.5};l[10]={x:.5,y:.2};l[152]={x:.5,y:.75};
 const result={faceLandmarks:[l],faceBlendshapes:[{categories:[[ 'eyeBlinkLeft',.05],['eyeBlinkRight',.05],['browInnerUp',.1]].map(([categoryName,score])=>({categoryName,score}))}]};
 const signal=faceSignal(result,1.5);assert.ok(signal);
 const s={};for(const t of [0,50,100])faceControl(s,signal,t);
 assert.equal(s.calibrated,true);
});
test('persistent glow has no stroked oval and retains power and shield states',()=>{
 const code=game.slice(game.indexOf('function drawHeroGlow('),game.indexOf('// Small vector effects'));
 assert.match(code,/createRadialGradient/);
 assert.match(code,/drawHeroGlow\(p,xx,p.y,hh,av\)/);
 assert.match(code,/p\.shield>0\?'#a5f4ff'/);
 // The only persistent hero ellipse is the ground shadow.
 assert.equal((code.match(/ctx\.ellipse\(/g)||[]).length,1);
 assert.match(code,/p\.heroCharge>0/);
});
