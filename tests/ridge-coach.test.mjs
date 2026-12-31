import test from 'node:test'
import assert from 'node:assert/strict'
import {guide} from '../dist/games/ridge/coach.js'
import {makeBike} from '../dist/games/ridge/riders60.js'
import {rider} from '../dist/games/ridge/race.js'
for(const [mode,first,second] of [['standing','Lean left','Jump'],['couch','Lean left','Raise a hand'],['face','Tilt left','Tap']]){
 test('guide matches '+mode,()=>{
 const html=guide(mode,mode==='face'?1:2)
 assert.equal(html.split('<svg').length-1,3)
 assert.ok(html.includes(first)&&html.includes(second))
 assert.ok(html.includes(mode==='face'?'Solo':'Two riders'))
 })
}
test('Maya rides in P2 and her braid responds to a turn',()=>{
 const a=makeBike(0),b=makeBike(1),p=rider(1,2)
 assert.equal(a.root.getObjectByName('Maya braid'),undefined)
 const braid=b.root.getObjectByName('Maya braid')
 b.update(p);const y=braid.rotation.y
 p.lean=.66;b.update(p);assert.ok(braid.rotation.y<y)
})
