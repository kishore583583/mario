import test from 'node:test';
import assert from 'node:assert/strict';
import {inferenceDelay,physicsSteps} from '../dist/tracking.js';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
test('startup resize does not invoke camera UI before initialization',()=>{
 const start=source.indexOf('let cameraUiReady=false');
 const firstResize=source.indexOf('\nresize();');
 const ready=source.indexOf('cameraUiReady=true');
 assert.ok(start<firstResize&&firstResize<ready);
 assert.match(source,/if\(cameraUiReady&&state!==['"]menu['"]\)cameraLabels\(\)/);
});
test('inference always yields to rendering and adapts to slower model',()=>{
 assert.ok(inferenceDelay(10,1)>=28);
 assert.ok(inferenceDelay(150,2)>inferenceDelay(50,2));
 assert.ok(inferenceDelay(20,4)>=inferenceDelay(20,1));
 assert.ok(inferenceDelay(1000,4)<=180);
});
test('physics catches up slow frames using safe substeps',()=>{
 const steps=physicsSteps(.1);assert.ok(steps.length>=3);assert.ok(steps.every(x=>x<=1/30));
 assert.ok(Math.abs(steps.reduce((a,b)=>a+b,0)-.1)<1e-8);
 assert.ok(physicsSteps(30).reduce((a,b)=>a+b,0)<=.12000001);
 assert.deepEqual(physicsSteps(-1),[]);
});
test('camera watchdog is timer based rather than dependent on video-frame callbacks',()=>{
 assert.match(source,/inferenceTimer=setTimeout\(run,delayMs\)/);
 assert.match(source,/now-lastFrameAt>12000/);
 assert.match(source,/video\.play\(\)\.catch/);
});

test('real resize fills the rendered canvas height on portrait and landscape phones',async()=>{
 const {runInNewContext}=await import('node:vm');
 const fn=source.slice(source.indexOf('function resize(){'),source.indexOf('let resizeTimer='));
 const phoneSizes=[[390,844],[844,390],[430,932],[932,430],[1366,768]];
 for(const [width,height] of phoneSizes){
  const style={};
  const canvas={width:0,height:0,getBoundingClientRect(){return {width,height}}};
  const ctx={window:{visualViewport:{width,height}},innerWidth:width,innerHeight:height,document:{documentElement:{style:{setProperty(k,v){style[k]=v}}}},canvas,H:810,W:1600,scale:1,dpr:1,viewScale:1,devicePixelRatio:3,isMobileSafari:true,settings:{mode:'camera'},cameraUiReady:false,state:'playing'};
  runInNewContext(fn+'\nresize()',ctx);
  assert.ok(Math.abs(ctx.scale*ctx.H-height)<1e-8);
  assert.ok(Math.abs(ctx.scale*ctx.W-width)<1e-8);
  assert.equal(style['--game-width'],width+'px');
  assert.equal(style['--game-height'],height+'px');
  assert.equal(canvas.height,Math.round(height*1.25));
 }
});
