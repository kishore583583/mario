import {race,step,clamp,rank,routes} from './race.js'
import {view} from './view.js'
import {controls} from '../play-controls.js'
import {guide} from '../ridge/coach.js'
import * as C from '../animal-run/camera.js'
import {enableAudio,chime} from '../ridge/coins.js'
const $=id=>document.getElementById(id)
let count=1,level=0,mode='menu',r,draw,last,inputs=[],keys={},active=false,ready=0,go=0,session=0
function show(state){
 mode=state;keys={};last=performance.now()
 for(const el of document.querySelectorAll('section'))el.hidden=el.id!==state
 for(const p of inputs){p.drag=null;p.steer=p.motion=0;p.tapped=false}
}
function choose(id,index){
 for(const [i,b] of [...$(id).children].entries())b.setAttribute('aria-pressed',i===index)
}
function setCount(n){count=n;choose('drivers',n-1);if(n===2&&controller.mode==='face')controller.choose('standing')}
const controller=controls($('controlRow'),$('instructions'),value=>{
 if(value==='face'){setCount(1);$('instructions').textContent='Tilt your head to steer. Raise eyebrows or tap to boost.'}
 else $('instructions').textContent=value==='touch'?'Drag to steer and tap to boost. Keyboard · A/D + Space or arrows + Enter.':'Lean to steer. Raise a hand for turbo. Lower your shoulders to brake.'
})
controller.choose('touch');choose('course',0);setCount(1)
for(const [i,b] of [...$('course').children].entries())b.onclick=()=>choose('course',level=i)
for(const [i,b] of [...$('drivers').children].entries())b.onclick=()=>setCount(i+1)
function close(){active=false;session++;C.close()}
function back(){close();show('menu')}
for(const b of document.querySelectorAll('.back'))b.onclick=back
$('start').onclick=()=>{
 enableAudio(true)
 if(controller.mode==='touch')return begin()
 $('demo').innerHTML=guide(controller.mode,count).replace('How to ride','How to race').replace('riders','drivers').replaceAll('Jump','Boost').replace('Lift off','Turbo').replace('to jump','to boost').replace('Boost or raise a hand','Raise a hand')
 show('lesson')
}
$('ready').onclick=async()=>{
 const id=++session
 show('setup');ready=0;$('guide').textContent='Allow front camera access'
 try{await C.open(count,()=>$('guide').textContent='Preparing tracking…',controller.mode)
 if(id!==session)return C.close()
 active=true
 }catch{if(id===session){close();$('guide').textContent='Camera unavailable. Try touch controls.'}}
}
$('fallback').onclick=()=>{close();controller.choose('touch');begin()}
function begin(){
 r=race(count,level);go=2.5
 document.querySelectorAll('aside').forEach(a=>a.remove())
 inputs=Array.from({length:count},(_,i)=>{
  const a=document.createElement('aside')
  a.innerHTML='<div><b></b><span></span><progress max="1"></progress></div><button>Boost</button>'
  $('play').insertBefore(a,$('pause'))
  const p={a,btn:a.querySelector('button'),steer:0,motion:0,fx:0}
  a.onpointerdown=e=>{
   if(e.target===p.btn){p.tapped=true;return}
   a.setPointerCapture(e.pointerId);p.drag={x:e.clientX,id:e.pointerId}
  }
  a.onpointermove=e=>{
   if(p.drag?.id!==e.pointerId)return
   const dx=e.clientX-p.drag.x
   if(Math.abs(dx)>5)p.drag.moved=true
   p.steer=clamp(dx/40,-1,1)
  }
  a.onpointerup=e=>{if(p.drag?.id===e.pointerId){if(!p.drag.moved)p.tapped=true;p.steer=0;p.drag=null}}
  a.onpointercancel=()=>{p.drag=null;p.steer=0}
  return p
 })
 try{draw??=view($('lake'));draw(r)}
 catch(e){console.error(e);back();$('instructions').textContent='3D graphics unavailable. Enable WebGL and reload.';return}
 show('play')
}
function stop(end=false){
 if(mode!=='play')return
 show('stop')
 if(end)close()
 $('result').textContent=end?'Finish line':'Paused'
 $('route').textContent=routes[level]
 $('stats').innerHTML=r.boats.slice(0,count).map(b=>'P'+(b.i+1)+' · '+['1st','2nd','3rd','4th','5th'][rank(r,b)-1]+' · '+(b.finish||r.t).toFixed(1)+' s · '+b.score+' gates').join('<br>')
 $('resume').hidden=end
}
$('pause').onclick=()=>stop()
$('resume').onclick=()=>show('play')
$('again').onclick=()=>{if(controller.mode!=='touch'&&!active)$('start').click();else begin()}
onkeydown=e=>{if(mode==='play'){keys[e.code]=true;if(e.code==='Escape')stop();if(['Space','Enter','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()}}
onkeyup=e=>keys[e.code]=false
onpagehide=close
document.onvisibilitychange=()=>{if(document.hidden)stop()}
function read(t){
 const out=C.read(t,controller.mode!=='couch',true)
 if(!out)return
 if(mode==='setup'){
  const ok=out.registered&&out.people.every(p=>p.present)
  ready=ok?ready||t:0
  $('guide').textContent=ok?'Ready! Hold steady…':out.detected+' / '+count+' in view'
  if(ok&&t-ready>1100)begin()
  return
 }
 inputs.forEach(p=>{p.motion=0;p.brake=false})
 for(const [i,k] of out.actions){
  if(k==='pause')return stop()
  if(k==='boost')inputs[i].tapped=true
  if(k==='duck')inputs[i].brake=true
  if(k==='left'||k==='right')inputs[i].motion=k==='left'?-1:1
 }
 for(const i of out.jumps)inputs[i].tapped=true
}
function frame(t){
 requestAnimationFrame(frame)
 if(active&&['setup','play'].includes(mode))try{read(t)}catch{close();inputs.forEach(p=>{p.motion=0;p.brake=false});$('guide').textContent='Tracking lost. Use touch.'}
 if(mode!=='play')return
 const dt=clamp((t-last)/1000,0,.18);last=t
 go=Math.max(0,go-dt)
 const controls=inputs.map((p,i)=>{
  const left=(!i&&keys.KeyA)||(i===count-1&&keys.ArrowLeft),right=(!i&&keys.KeyD)||(i===count-1&&keys.ArrowRight)
  return {steer:Number(!!right)-Number(!!left)||p.steer||p.motion,boost:p.tapped||(!i&&keys.Space)||(i===count-1&&keys.Enter),brake:p.brake}
 })
 if(!go)for(let d=dt;d>0;d-=1/90)step(r,controls,Math.min(d,1/90))
 inputs.forEach((p,i)=>{
  const b=r.boats[i]
  if(b.fx!==p.fx){p.fx=b.fx;if(b.notice!=='Rock hit')chime(i,count)}
  p.tapped=false
  p.a.querySelector('b').textContent='P'+(i+1)+'  ·  '+['Orange','Teal'][i]+'  ·  '+rank(r,b)+'/5'
  p.a.querySelector('span').textContent=b.place?'Finished':b.flash?b.notice:Math.round(b.v*2.237)+' mph  ·  '+Math.ceil(r.end-b.s)+' m'
  p.a.querySelector('progress').value=b.s/r.end
  p.btn.textContent=b.boost?'Turbo!':b.charge>=.99?'Boost':Math.round(b.charge*100)+'%'
 })
 $('call').textContent=go?Math.ceil(go):r.t<.65?'Go!':''
 draw(r)
 if(r.boats.slice(0,count).every(b=>b.place))stop(true)
}
$('start').disabled=false
requestAnimationFrame(frame)
