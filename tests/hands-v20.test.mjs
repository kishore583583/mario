import test from 'node:test';
import assert from 'node:assert/strict';
import {handSignal, handControl} from '../dist/tracking.js';
const coords=[[.5,.70],[.44,.65],[.42,.59],[.39,.54],[.36,.49],[.42,.52],[.42,.445],[.42,.37],[.42,.295],[.49,.50],[.49,.425],[.49,.35],[.49,.275],[.56,.52],[.56,.445],[.56,.37],[.56,.295],[.62,.55],[.62,.475],[.62,.40],[.62,.325]];
const landmarks=coords.map(([x,y])=>({x,y,z:0}));
test('turning the open right hand over reverses direction, wrist tilt alone does not',()=>{
 const palm=handSignal(landmarks), back=handSignal(landmarks.map(p=>({...p,x:1-p.x})));
 assert.equal(back.shape,'forward');assert.equal(palm.shape,'reverse');
 const rotated=handSignal(landmarks.map(p=>({...p,x: .5-(p.y-.5),y:.5+(p.x-.5)})));
 assert.equal(rotated.shape,'reverse');
 const edge=handSignal(landmarks.map(p=>({...p,x:.5+(p.x-.5)*.1})));
 assert.equal(edge.shape,'edge');
 const s={};handControl(s,back,0);assert.equal(handControl(s,back,100).direction,1);
 handControl(s,edge,200);assert.equal(handControl(s,edge,300).direction,1);
 handControl(s,palm,400);assert.equal(handControl(s,palm,500).direction,-1);
});
const sig=(shape,reach,extended=0,facing=1)=>({shape,reach,extended,facing,face:facing*.65});
test('finger flick from curled fingers triggers one small jump, even with a single sampled peak',()=>{
 const s={};const curled=sig('duck',[.18,.20,.15,.05]),flick=sig('leap',[.72,.78,.67,.05],3);
 handControl(s,curled,100);assert.equal(handControl(s,curled,200).duck,true);
 const out=handControl(s,{...flick,shape:'neutral'},300);assert.equal(out.jump,true);assert.equal(out.leap,false);assert.equal(out.duck,false);assert.equal(out.direction,1);
 assert.equal(handControl(s,curled,400).jump,false);assert.equal(handControl(s,curled,700).duck,true);
 const again=handControl(s,{...flick,shape:'neutral'},800);assert.equal(again.jump,true);
 assert.equal(handControl(s,flick,900).jump,false);assert.equal(handControl(s,flick,1000).leap,false);
});
test('a held fist ducks, ordinary release and rotation do not produce flicks',()=>{
 const s={};const tight=sig('duck',[-.08,-.1,-.12,-.1]),open=sig('forward',[.8,.8,.8,.8],4);
 handControl(s,tight,100);assert.equal(handControl(s,tight,200).duck,true);assert.equal(handControl(s,tight,600).jump,false);
 assert.equal(handControl(s,open,700).jump,false);assert.equal(handControl(s,open,800).direction,1);
 const reversed=sig('reverse',[1.2,1.2,1.2,1.2],4,-1);
 assert.equal(handControl(s,reversed,900).jump,false);assert.equal(handControl(s,reversed,1000).direction,-1);
 handControl(s,null,1100);assert.equal(handControl(s,open,1200).jump,false);
});
test('sideways hand stops if held; camera loss clears all motion',()=>{
 const s={};const open=sig('forward',[.7,.7,.7,.7],4);const edge=sig('edge',[.7,.7,.7,.7],4,0);
 handControl(s,open,0);handControl(s,open,100);handControl(s,edge,200);handControl(s,edge,300);
 assert.equal(handControl(s,edge,600).direction,0);
 assert.equal(handControl(s,null,700).direction,0);
});
