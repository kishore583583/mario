import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {humanBones} from '../dist/games/yoga/humans.js';import {POSES,blendPose,roster} from '../dist/games/yoga/poses.js';
function model(name){return JSON.parse(readFileSync(new URL('../dist/games/yoga/models/'+name+'.json',import.meta.url),'utf8'))}
function transform(m,i,p){let k=i*16;return [0,1,2].map(r=>m[k+r]*p[0]+m[k+4+r]*p[1]+m[k+8+r]*p[2]+m[k+12+r])}
function distance(a,b){return Math.hypot(...a.map((x,i)=>x-b[i]));}
for(const f of roster(4)) test(f.style+' has a real clothed polygon mesh and finite skeletal deformation through every pose',()=>{
  const m=model(f.style);assert.ok(m.vertexCount>9000);assert.ok(m.indexCount>50000);assert.equal(Buffer.from(m.vertices,'base64').byteLength,m.vertexCount*18*4);
  for(let i=0;i<POSES.length;i++)for(let n=0;n<=10;n++){let p=blendPose(POSES[i],POSES[(i+1)%POSES.length],n/10),b=humanBones(m.joints,p,n);assert.equal(b.length,15*16);assert.ok(b.every(Number.isFinite));for(let side=0;side<2;side++){const a=m.joints.sides[side],k=3+side*6;
     assert.ok(Math.abs(distance(transform(b,k,a.shoulder),transform(b,k,a.elbow))-distance(a.shoulder,a.elbow))<1e-5);
     assert.ok(distance(transform(b,k,a.elbow),transform(b,k+1,a.elbow))<1e-5);
     assert.ok(distance(transform(b,k+1,a.wrist),transform(b,k+2,a.wrist))<1e-5);
  }}
});
test('prayer wrists are in front of the chest and close together instead of clipping the torso',()=>{for(const f of roster(4)){const m=model(f.style),b=humanBones(m.joints,POSES.find(p=>p.prayer===1));const l=transform(b,5,m.joints.sides[0].wrist),r=transform(b,11,m.joints.sides[1].wrist);assert.ok(l[2]>.26&&r[2]>.26);assert.ok(distance(l,r)<.30);}});
