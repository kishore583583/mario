import {guide} from './coach.js?v=60'
import {enableAudio,chime,pickup} from './coins.js?v=59'
import {breakSide,crossing} from './crossings.js?v=59'
import {controls} from '../play-controls.js?v=51'
import * as C from '../animal-run/camera.js?v=51'
import {course,rider,jump,step,trails,lengths} from './race.js?v=59'
import {engine} from './valley60.js'
const $=id=>document.getElementById(id)
let n=1,l=0,state='menu',keys={},players=[],events,ready=0,tracking=false,build,render,last=0,missing=0
let sound=true
$('sound').onclick=()=>{
 sound=!sound;enableAudio(sound);$('sound').textContent=sound?'Sound on':'Sound off'
 $('sound').setAttribute('aria-pressed',sound)
 if(sound)chime(0,1)
}
function select(id,k){[...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k))}
const ctrl=controls($('controlRow'),$('instructions'),v=>{if(v==='face')count(1)})
function count(num){n=num;select('count',n-1);if(n===2&&ctrl.mode==='face')ctrl.choose('standing')}
trails.forEach((name,i)=>{
 const b=document.createElement('button');b.innerHTML=name+'<span>'+lengths[i]+' m</span>';b.onclick=()=>{l=i;select('trails',i)};$('trails').append(b)
})
select('trails',0);count(1)
;[...$('count').children].forEach((b,i)=>b.onclick=()=>count(i+1))
function show(id){
 state=id;keys={};last=performance.now()
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id)
 players.forEach(p=>{p.drag=null;p.braking=false;p.touch=p.motion=0})
}
function closeCam(){tracking=false;C.close()}
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{closeCam();show('menu')})
async function start(){
 enableAudio(sound)
 if(ctrl.mode==='touch'){closeCam();begin();return}
 show('setup');ready=0;$('guide').textContent='Allow the front camera…'
 try{await C.open(n,()=>$('guide').textContent='Loading motion controls…',ctrl.mode);if(state==='setup')tracking=true;else C.close()}
 catch{closeCam();$('guide').textContent='Camera unavailable. Use touch or go back to retry.'}
}
$('ride').onclick=()=>{
 if(ctrl.mode==='touch')return start()
 $('demo').innerHTML=guide(ctrl.mode,n)
 show('lesson')
 $('ready').focus({preventScroll:true})
}
$('ready').onclick=()=>{ $('demo').replaceChildren();start() }
$('fallback').onclick=()=>{ctrl.choose('touch');start()}
function begin(){
 events=course(l);missing=0;$('hint').hidden=true
 document.querySelectorAll('aside').forEach(a=>a.remove())
 players=Array.from({length:n},(_,i)=>{
 const p=rider(i,n),a=document.createElement('aside')
 a.innerHTML='<div><b></b> <span class="gold" aria-label="Coins">⬤ 0</span><progress max="'+lengths[l]+'"></progress></div><strong></strong><button class="brake">Brake</button><button>Jump</button>'
 $('run').insertBefore(a,$('pause'))
 p.badge=a.querySelector('.gold');p.hud=a.querySelector('b');p.note=a.querySelector('strong');p.bar=a.querySelector('progress')
 a.onpointerdown=e=>{
 if(e.target.classList.contains("brake")){p.braking=true;e.target.setPointerCapture(e.pointerId);return}
 if(e.target.tagName==='BUTTON'){jump(p,events);return}
 a.setPointerCapture(e.pointerId);p.drag={id:e.pointerId,x:e.clientX,t:performance.now()}
 }
 a.onpointermove=e=>{
 if(p.drag?.id!==e.pointerId)return
 const dx=e.clientX-p.drag.x
 if(Math.abs(dx)>6||p.drag.moved){p.drag.moved=true;p.touch=Math.max(-1,Math.min(1,dx/32))}
 }
 a.onpointerup=e=>{if(e.target.classList.contains("brake"))p.braking=false;if(p.drag?.id===e.pointerId){if(!p.drag.moved&&performance.now()-p.drag.t<450)jump(p,events);p.touch=0;p.drag=null}}
 a.onpointercancel=()=>{p.braking=false;p.drag=null;p.touch=0}
 return p
 })
 try{build??=engine($('world'));render=build(l,events,n);render(players)}
 catch(e){closeCam();show('menu');$('instructions').textContent='3D unavailable. Enable WebGL and reload.';console.error(e);return}
 show('run')
}
function stop(end=false){
 if(state!=='run')return
 show('stop')
 if(end)closeCam()
 $('trail').textContent=trails[l]
 const diff=players[0].time-players[n-1].time
 $('result').textContent=!end?'Paused':n===1?'Trail complete':Math.abs(diff)<.005?'Dead heat':'Rider '+(diff<0?1:2)+' wins!'
 $('times').innerHTML=players.map(p=>(n===2?(p.i?'P2 Maya':'P1 Leo'):'P1')+' · '+p.time.toFixed(2)+' s · '+p.score+' pts · '+p.coins+' coins').join('<br>')
 $('resume').hidden=end;$('next').hidden=!end||l===2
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
 if(['Space','KeyW','ArrowUp'].includes(e.code)){e.preventDefault();jump(players[e.code==='ArrowUp'?n-1:0],events)}
 if(e.code==='Escape')stop()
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
 players.forEach(p=>p.motion=0)
 for(const [i,k] of r.actions){if(k==='pause')return stop();if(k==="duck")players[i].duck=t+280;if(k==="left"||k==='right')players[i].motion=k==='left'?-1:1}
 for(const i of r.jumps)jump(players[i],events)
}
function tick(t){
 requestAnimationFrame(tick)
 let dt=Math.min(.25,Math.max(0,(t-last)/1000));last=t
 if(state==='setup')dt=0; if(tracking&&(state==='setup'||state==='run'))try{read(t)}catch{closeCam();$('guide').textContent='Tracking lost. Use touch.';players.forEach(p=>p.motion=0);$('hint').hidden=false;$('hint').textContent='Tracking lost · Drag to steer'}
 if(state!=='run')return
 for(const p of players){
 const left=(!p.i&&keys.KeyA)||(p.i===n-1&&keys.ArrowLeft),right=(!p.i&&keys.KeyD)||(p.i===n-1&&keys.ArrowRight)
 const input={steer:Number(!!right)-Number(!!left)||p.touch||p.motion,brake:Number(!!(p.braking||(!p.i&&keys.KeyS)||(p.i===n-1&&keys.ArrowDown)||p.duck>t)),throttle:true}
 const prior=p.coins
 for(let u=dt;u>0;u-=1/90)step(p,input,l,events,Math.min(u,1/90))
 if(p.coins!==prior)pickup(p,n)
 p.hud.textContent=(n===2?(p.i?'P2 Maya':'P1 Leo'):'P1')+' · '+Math.round(p.v*3.6)+' km/h · '+p.score+' pts'
 p.bar.value=p.s;const gap=crossing(p.s)-p.s,side=breakSide(p.s)
 p.note.textContent=gap>3&&gap<23&&side?(side>0?'← Keep left':'Keep right →'):p.done?'Finished · '+p.time.toFixed(2)+' s':p.flash?p.msg:p.slip>.74?"Skid":""
 }
 render(players)
 if(players.every(p=>p.done))stop(true)
}
requestAnimationFrame(tick)
$('ride').disabled=false
