import {guide} from '../ridge/coach.js?v=60'
import {enableAudio,chime,pickup} from '../ridge/coins.js?v=59'
import {party,advance,fallTime,jump,fire,tracks as trails,lengths} from './play.js?v=64'
import {engine} from './scene.js?v=64'
import {controls} from '../play-controls.js?v=51'
import * as C from '../animal-run/camera.js?v=51'
const $=id=>document.getElementById(id)
let n=1,l=0,state='menu',keys={},players=[],ready=0,tracking=false,build,render,last=0,missing=0
let sound=true,audio
function pitSound(impact){
 if(!audio||!sound)return
 const t=audio.currentTime,d=impact?.52:fallTime
 const gain=audio.createGain(),osc=audio.createOscillator()
 osc.type=impact?'triangle':'sine'
 osc.frequency.setValueAtTime(impact?172:930,t)
 osc.frequency.exponentialRampToValueAtTime(impact?32:83,t+d*.85)
 gain.gain.setValueAtTime(.0001,t)
 gain.gain.exponentialRampToValueAtTime(impact?.32:.087,t+.025)
 gain.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+d)
 const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*d),audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/data.length)
 const noise=audio.createBufferSource(),filter=audio.createBiquadFilter()
 filter.type='lowpass';filter.frequency.setValueAtTime(impact?750:1800,t)
 filter.frequency.exponentialRampToValueAtTime(impact?70:320,t+d)
 noise.buffer=buffer;noise.connect(filter);filter.connect(gain);noise.start()
}
function blast(bolt){
 if(!audio||!sound)return
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type=bolt?'triangle':'sine';o.frequency.setValueAtTime(bolt?960:520,t);o.frequency.exponentialRampToValueAtTime(53,t+.19)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.085,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.24)
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.25)
}
$('sound').onclick=()=>{
 sound=!sound;enableAudio(sound);$('sound').textContent=sound?'Sound on':'Sound off'
 $('sound').setAttribute('aria-pressed',sound)
 if(sound)chime(0,1)
}
function select(id,k){[...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k))}
const ctrl=controls($('controlRow'),$('instructions'),v=>{if(v==='face')count(1);if(v==='touch')$('instructions').textContent='Drag in any direction on your side. Tap to jump. Keyboard · WASD + Space or arrows + /.'})
function count(num){n=num;select('count',n-1);if(n===2&&ctrl.mode==='face')ctrl.choose('standing')}
trails.forEach((name,i)=>{
 const b=document.createElement('button');b.innerHTML=name+'<span>'+lengths[i]+' m</span>';b.onclick=()=>{l=i;select('trails',i)};$('trails').append(b)
})
select('trails',0);count(1)
;[...$('count').children].forEach((b,i)=>b.onclick=()=>count(i+1))
function show(id){
 state=id;keys={};last=performance.now()
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id)
 players.forEach(p=>{p.drag=null;p.firing=false;p.depth=p.near=p.touch=p.motion=0})
}
function closeCam(){tracking=false;C.close()}
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{closeCam();show('menu')})
async function start(){
 enableAudio(sound)
 try{if(sound){audio??=new AudioContext();audio.resume().catch(()=>{})}}catch{}
 if(ctrl.mode==='touch'){closeCam();begin();return}
 show('setup');ready=0;$('guide').textContent='Allow the front camera…'
 try{await C.open(n,()=>$('guide').textContent='Loading motion controls…',ctrl.mode);if(state==='setup')tracking=true;else C.close()}
 catch{closeCam();$('guide').textContent='Camera unavailable. Use touch or go back to retry.'}
}
$('ride').onclick=()=>{
 if(ctrl.mode==='touch')return start()
 $('demo').innerHTML=guide(ctrl.mode,n).replace('How to ride','How to play').replace('riders','heroes').replace('Dip your shoulders to brake.','Move closer or farther to change your position.')+
 '<p class="powerTip">'+(ctrl.mode==='face'?'Raise your eyebrows':'Spread both arms wide')+' for chain lightning. Pulse fires automatically in camera mode.</p>'
 show('lesson')
 $('ready').focus({preventScroll:true})
}
$('ready').onclick=()=>{ $('demo').replaceChildren();start() }
$('fallback').onclick=()=>{ctrl.choose('touch');start()}
function begin(){
 $('pit').hidden=true;$('run').classList.remove('falling')
 missing=0;$('hint').hidden=true
 document.querySelectorAll('aside').forEach(a=>a.remove())
 players=party(n,l).map(p=>{
 const a=document.createElement('aside')
 a.innerHTML='<div><b></b> <span class="gold" aria-label="Gems">⬤ 0</span><progress max="'+lengths[l]+'"></progress></div><strong></strong><button class="pulse">Pulse</button><button class="storm">Storm</button><button class="jump">Jump</button>'
 $('run').insertBefore(a,$('pause'))
 p.stormBtn=a.querySelector('.storm');p.badge=a.querySelector('.gold');p.hud=a.querySelector('b');p.note=a.querySelector('strong');p.bar=a.querySelector('progress')
 a.onpointerdown=e=>{
 if(e.target.classList.contains("pulse")){p.firing=true;e.target.setPointerCapture(e.pointerId);fire(p,"pulse");return}
 if(e.target.classList.contains("storm")){fire(p,"storm");return}
 if(e.target.tagName==='BUTTON'){jump(p);return}
 a.setPointerCapture(e.pointerId);p.drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}
 }
 a.onpointermove=e=>{
 if(p.drag?.id!==e.pointerId)return
 const dx=e.clientX-p.drag.x,dy=p.drag.y-e.clientY
 if(Math.hypot(dx,dy)>6||p.drag.moved){p.drag.moved=true;p.depth=Math.max(-1,Math.min(1,dy/44));p.touch=Math.max(-1,Math.min(1,dx/32))}
 }
 a.onpointerup=e=>{if(e.target.classList.contains("pulse"))p.firing=false;if(p.drag?.id===e.pointerId){if(!p.drag.moved&&performance.now()-p.drag.t<450)jump(p);p.touch=p.depth=0;p.drag=null}}
 a.onpointercancel=()=>{p.firing=false;p.drag=null;p.touch=p.depth=0}
 return p
 })
 try{build??=engine($('world'));render=build;render(players)}
 catch(e){closeCam();show('menu');$('instructions').textContent='3D unavailable. Enable WebGL and reload.';console.error(e);return}
 show('run')
}
function stop(end=false){
 if(state!=='run')return
 show('stop')
 if(end)closeCam()
 $('trail').textContent=trails[l]
 const total=players.reduce((a,p)=>a+p.score,0)
 $('result').textContent=!end?'Paused':n===1?'Stage clear':'Team clear · '+total+' pts'
 $('times').innerHTML=players.map(p=>(n===2?(p.i?'P2 Luna':'P1 Rust'):'P1')+' · '+p.time.toFixed(2)+' s · '+p.score+' pts · '+p.coins+' gems · '+p.kills+' defeated').join('<br>')
 $('resume').hidden=end;$('next').hidden=!end||l===trails.length-1
}
$('pause').onclick=()=>stop()
$('resume').onclick=()=>show('run')
$('again').onclick=()=>{closeCam();start()}
$('next').onclick=()=>{select('trails',++l);start()}
onpagehide=closeCam
document.onvisibilitychange=()=>{if(document.hidden)stop()}
onkeydown=e=>{
 if(state!=='run')return
 keys[e.code]=true;if(e.repeat)return
 if(['Space','Slash'].includes(e.code)){e.preventDefault();jump(players[e.code==='Slash'?n-1:0])}
 if(e.code==='Escape')stop()
 if(e.code==='KeyE'||e.code==='Enter')fire(players[e.code==='KeyE'?0:n-1],'storm')
}
onkeyup=e=>keys[e.code]=false
function read(t){
 const r=C.read(t,ctrl.mode!=='couch',true);if(!r)return
 const ok=r.registered&&r.people.every(p=>p.present)
 if(state==='setup'){
 ready=ok?(ready||t):0
 $('guide').textContent=ok?'Starting in '+Math.max(1,Math.ceil((ready+2000-t)/1000)):r.detected+' / '+n+' in view · '+(n===2?'Sit or stand side by side':'Face the camera')
 if(ok&&t-ready>=2000)begin()
 return
 }
 missing=ok?0:missing||t;$('hint').hidden=ok||t-missing<600;$('hint').textContent='Move into view or drag to steer'
 players.forEach((p,i)=>{
  p.motion=p.near=0
  const person=r.people[i]
  if(!person?.present||!person.size)return
  p.neutral??=person.size
  const diff=person.size/p.neutral-1
  p.near=Math.sign(diff)*Math.min(1,Math.max(0,Math.abs(diff)-.08)*7)
 })
 for(const [i,k] of r.actions){if(k==='pause')return stop();if(k==='boost')fire(players[i],'storm');if(k==="left"||k==='right')players[i].motion=k==='left'?-1:1}
 for(const i of r.jumps)jump(players[i])
}
function tick(t){
 requestAnimationFrame(tick)
 let dt=Math.min(.25,Math.max(0,(t-last)/1000));last=t
 if(state==='setup')dt=0; if(tracking&&(state==='setup'||state==='run'))try{read(t)}catch{closeCam();$('guide').textContent='Tracking lost. Use touch.';players.forEach(p=>p.motion=0);$('hint').hidden=false;$('hint').textContent='Tracking lost · Drag to steer'}
 if(state!=='run')return
 const inputs=players.map(p=>{
 const left=(!p.i&&keys.KeyA)||(p.i===n-1&&keys.ArrowLeft),right=(!p.i&&keys.KeyD)||(p.i===n-1&&keys.ArrowRight)
 const input={steer:Number(!!right)-Number(!!left)||p.touch||p.motion,depth:Number(!!((!p.i&&keys.KeyW)||(p.i===n-1&&keys.ArrowUp)))-Number(!!((!p.i&&keys.KeyS)||(p.i===n-1&&keys.ArrowDown)))||p.depth||p.near}
 p.prior=p.coins
 const auto=tracking&&p.time>=(p.autoAt||0)&&p.level.items.some(o=>o.hp&&['zombie','warden','crate'].includes(o.type)&&o.s>=p.s&&o.s-p.s<12)
 if(auto||p.firing||(!p.i&&keys.KeyQ)||(p.i===n-1&&keys.ShiftRight)){
  if(fire(p,'pulse')&&auto)p.autoAt=p.time+1.45
 }
 return input
 })
 advance(players,inputs,dt)
 const r=players[0].level.rescue
 if(r&&!r.sounded){pitSound(false);r.sounded=true}
 if(r&&r.elapsed>=fallTime&&!r.impact){pitSound(true);r.impact=true}
 $('run').classList.toggle('falling',!!r)
 $('pit').hidden=!r
 $('pit').textContent=r?(r.elapsed<fallTime?(n===2?(r.who?'Luna fell!':'Rust fell!'):'Into the pit!'):'↶  20 m back'):''
 for(const p of players){
 if(p.coins!==p.prior){pickup(p,n);if(p.msg==='Smash +60'&&p.flash>.38)p.badge.closest('aside').lastElementChild.firstChild.textContent='◆'}
 if(p.fireId!==(p.heard||0)){p.heard=p.fireId;blast(p.shots.at(-1)?.bolt)}
 p.hud.textContent=(n===2?(p.i?'P2 Luna':'P1 Rust'):'P1')+' · '+'♥'.repeat(p.hearts)+' · '+p.score+' pts'
 p.bar.value=p.s
 p.stormBtn.textContent=p.storm>0?p.storm.toFixed(1)+'s':'Storm'
 p.stormBtn.classList.toggle('cool',p.storm>0)
 const gap=p.level.holes.find(g=>g.a>p.s&&g.a-p.s<10)
 p.note.textContent=r?'':p.done?'Stage clear':p.wave!=null?(p.wave>1.45&&p.wave<3?'Jump!':'Attack the warden'):gap?(gap.side===0?'Jump!':gap.side>0?'← Left or jump':'Right or jump →'):p.flash?p.msg:''
 }
 render(players)
 if(players.every(p=>p.done))stop(true)
}
requestAnimationFrame(tick)
$('ride').disabled=false
