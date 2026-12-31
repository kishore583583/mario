import test from 'node:test';
import assert from 'node:assert/strict';
import {handSignal,handControl} from '../dist/tracking.js';
import {readFileSync} from 'node:fs';
test('open palm forward, thumb-only reverse, one finger or loss stops',()=>{
 const s={};const move=(shape,t)=>handControl(s,{x:.5,shape},t);
 move('forward',100);assert.equal(move('forward',200).direction,1);
 move('reverse',300);assert.equal(move('reverse',400).direction,-1);
 move('neutral',500);assert.equal(move('neutral',600).direction,0);
 move('forward',700);assert.equal(move('forward',800).direction,1);
 assert.equal(handControl(s,null,900).direction,0);
});
test('V jumps once per release, pinch kicks, fist ducks',()=>{
 const s={};const signal=(shape,t)=>handControl(s,{x:.5,shape},t);
 signal('neutral',0);signal('neutral',100);
 signal('jump',200);assert.equal(signal('jump',300).jump,true);
 assert.equal(signal('jump',800).jump,false);
 signal('neutral',900);signal('neutral',1000);
 signal('kick',1100);assert.equal(signal('kick',1200).kick,true);
 signal('duck',1300);assert.equal(signal('duck',1400).duck,true);
 handControl(s,null,1500);signal('jump',1600);assert.equal(signal('jump',1700).jump,false);
});
test('landmark V shape is classified and invalid points rejected',()=>{
 const l=Array.from({length:21},()=>({x:.5,y:.5}));
 const coords={0:[.5,.65],1:[.45,.59],2:[.41,.54],3:[.41,.51],4:[.4,.48],5:[.46,.49],6:[.44,.42],7:[.42,.35],8:[.40,.28],9:[.51,.48],10:[.54,.40],11:[.57,.32],12:[.60,.24],13:[.55,.50],14:[.56,.44],15:[.55,.49],16:[.54,.53],17:[.59,.53],18:[.59,.48],19:[.58,.51],20:[.57,.55]};
 for(const [i,[x,y]] of Object.entries(coords))l[i]={x,y};
 assert.equal(handSignal(l).shape,'leap');
 assert.equal(handSignal([]),null);
});
test('camera opens actual world and auto-starts when registered',()=>{
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 assert.match(game,/state='setup';paused=false;syncTVView\(\);reset\(\);\$\('#menu'\).classList.add\('hidden'\)/);
 assert.match(game,/slots.every\(s=>s.controlReady&&s.present\)/);
 assert.match(game,/HandLandmarker.createFromOptions/);
 assert.ok(!game.includes('fallbackToTouch'));
});

// Regression test: the actual setup and hand-input path, not just a string
// check. A recognized hand must start without any DOM button being clicked.
test('three recognized frames start the game and route subsequent hand input to the hero', async ()=>{
 const {runInNewContext}=await import('node:vm');
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 const start=game.slice(game.indexOf('function beginCameraWhenReady(){'),game.indexOf('function errorDetail'));
 const detect=game.slice(game.indexOf('function detectHand(now){'),game.indexOf('function detectPose(now){'));
 const els={'#cameraBox':{},'#overlay':{},'#setupGuide':{},'#statusDots i':{classList:{toggle(){},remove(){}}}};
 let opens=0,previews=0,jumps=0,kicks=0,leaps=0,signal={x:.5,y:.5,shape:'neutral'};
 const ctx={state:'setup',motionReady:true,registered:false,settings:{players:1},slots:[{}],players:[{}],document:{body:{insertBefore(a,b){assert.equal(a,els['#cameraBox']);assert.equal(b,els['#overlay'])}}},$:s=>els[s],startGame(){opens++;ctx.state='playing';ctx.players=[{}];Object.assign(ctx.slots[0],{armed:false,shape:'neutral',candidate:null,frames:0})},setCameraPreviewVisible(s){assert.equal(s,true);previews++},poseModel:{detectForVideo(){return {landmarks:[[]]}}},video:{videoWidth:640,videoHeight:480},handSignal:()=>signal,handControl,cameraLabels(){},gameTime:1,jump(i,assist,kind){if(kind==='leap')leaps++;else{assert.equal(kind,'small');jumps++}},kick(){kicks++},performance:{now:()=>100},lerp:(a,b,t)=>a+(b-a)*t,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),detectDurationMs:40,detectCountWindow:0,detectFpsAt:0,detectFps:0,lastPoseCount:0};
 runInNewContext(start+'\n'+detect,ctx);
 ctx.detectHand(100);ctx.detectHand(200);assert.equal(opens,0);
 ctx.detectHand(300);assert.equal(opens,1);assert.equal(previews,1);
 assert.equal(ctx.state,'playing');
 signal={x:.74,y:.5,shape:'forward'};ctx.detectHand(400);ctx.detectHand(500);
 assert.equal(ctx.players[0].cameraDir,1);assert.equal(ctx.players[0].cameraSpeed,1);
 signal={x:.74,y:.5,shape:'jump'};ctx.detectHand(600);ctx.detectHand(700);assert.equal(jumps,1);
 signal={x:.5,y:.5,shape:'neutral'};ctx.detectHand(1000);ctx.detectHand(1100);
 signal={x:.5,y:.5,shape:'kick'};ctx.detectHand(1200);ctx.detectHand(1300);assert.equal(kicks,1);
 signal={x:.5,y:.5,shape:'forward'};ctx.detectHand(1600);ctx.detectHand(1700);signal={x:.5,y:.5,shape:'leap'};ctx.detectHand(1800);ctx.detectHand(1900);assert.equal(leaps,1);
 signal=null;ctx.detectHand(2000);assert.equal(ctx.players[0].cameraDir,0);assert.equal(ctx.players[0].trackingMissing,true);
 assert.equal(ctx.beginCameraWhenReady(),false);assert.equal(opens,1);
});

test('strict thumb-up does not turn a closed fist into reverse, three fingers shoot',()=>{
 const coords={0:[.5,.70],1:[.44,.65],2:[.42,.59],3:[.41,.55],4:[.46,.53],5:[.42,.52],6:[.42,.46],7:[.43,.51],8:[.44,.54],9:[.49,.50],10:[.49,.44],11:[.50,.49],12:[.50,.54],13:[.56,.52],14:[.56,.46],15:[.55,.51],16:[.55,.55],17:[.62,.55],18:[.62,.48],19:[.61,.53],20:[.60,.57]};
 const l=Object.keys(coords).map(i=>({x:coords[i][0],y:coords[i][1]}));
 assert.equal(handSignal(l).shape,'duck');
 l[3]={x:.38,y:.45};l[4]={x:.37,y:.34};
 assert.equal(handSignal(l).shape,'reverse');
 for(const [m,p,d,t] of [[5,6,7,8],[9,10,11,12],[13,14,15,16]]){l[p]={x:l[m].x,y:l[m].y-.075};l[d]={x:l[m].x,y:l[m].y-.15};l[t]={x:l[m].x,y:l[m].y-.225}}
 assert.equal(handSignal(l).shape,'shoot');
 l[18]={x:.62,y:.475};l[19]={x:.62,y:.40};l[20]={x:.62,y:.325};
 assert.equal(handSignal(l).shape,'reverse');
});
test('small jump and leap use distinct trajectories; normal touch jumps remain unchanged',async()=>{
 const {runInNewContext}=await import('node:vm');
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function launch('),game.indexOf('function springBounce('));
 const p={id:0,wings:0,grow:0,landed:true,coyote:0,jumpAt:-10,kickTimer:0,duckUntil:-Infinity};
 const ctx={players:[p],state:'playing',paused:false,autoHold:false,tutorialRemaining:0,gameTime:1,isSport:()=>false,isWater:()=>false,sound(){}};
 runInNewContext(code,ctx);
 ctx.jump(0,false,'small');const short=-p.vy;
 p.landed=true;ctx.gameTime=3;ctx.jump(0,false,'leap');const long=-p.vy;
 p.landed=true;ctx.gameTime=5;ctx.jump(0);const normal=-p.vy;
 assert.equal(short,650);assert.equal(normal,790);assert.equal(long,960);assert.ok(long>normal&&normal>short);
});
