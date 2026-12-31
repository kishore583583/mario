import test from 'node:test'
import assert from 'node:assert/strict'
import {controls} from '../dist/games/play-controls.js'
import {faceControl} from '../dist/face-controls.js'
import {motionGesture} from '../dist/games/animal-run/tracking.js'
test('both games expose four working modes and start on standing',()=>{
 globalThis.document={createElement:()=>({dataset:{},setAttribute(k,v){this[k]=v}})}
 for(const animal of [true,false]){
 const row={children:[],append(b){this.children.push(b)},setAttribute(){}},help={},seen=[]
 const c=controls(row,help,id=>seen.push(id),animal)
 assert.equal(c.mode,'standing')
 for(const b of row.children){b.onclick();assert.equal(c.mode,b.dataset.mode);assert.equal(row.children.filter(x=>x['aria-pressed']==='true').length,1)}
 assert.deepEqual(seen,['touch','standing','couch','face'])
 assert.match(help.textContent,/tap to jump/i)
 }
})
test('calibrated face steers and never jumps from expressions',()=>{
 const s={},f={roll:0,left:0,right:0,brow:0}
 for(let i=0;i<3;i++)faceControl(s,f,i*90)
 const r=faceControl(s,{...f,roll:24,brow:1},300)
 assert.equal(r.direction,-1);assert.equal(r.jump,false)
 assert.equal(faceControl(s,null,400).direction,0)
})
test('seated jump uses a hand without visible knees',()=>{
 const s={},l=Array.from({length:33},()=>({visibility:0,x:.5,y:.5}))
 for(const i of [11,12,15,16])l[i]={visibility:1,x:i%2?.4:.6,y:i<15?.35:.7}
 const d={l,size:.3,x:.5,y:.45,aspect:1}
 let jumps=0
 for(let i=1;i<=9;i++){if(i===5)l[15].y=.19;if(motionGesture(s,d,i*80,false).jump)jumps++}
 assert.equal(jumps,1)
})
