import {advance,sword,thrust,wrist} from './swing.js'
import * as sounds from './audio.js'
import {sparks} from './sparks.js'
import {match,tick} from './match.js?v=67'
import {renderer} from './render.js?v=67'
import {clamp,owner} from '../../palm.js'
const $=id=>document.getElementById(id)
const view=renderer($('scene'),$('glow')),config=[0,0,+window.tvHands()]
let r,blades=[],mode='setup',time=0,ready=0,fist=0,freeze=0,feedback='',until=0
const menu=$('prismMenu'),touch=$('glow')
const show=(name,b)=>$(name).hidden=!b
let fx,muted=false
$('audio').onclick=()=>{sounds.unlock();sounds.mute(muted=!muted);$('audio').textContent=muted?'Sound off':'Sound on'}
document.addEventListener('pointerdown',sounds.unlock,{passive:true})
function options(){
 document.querySelectorAll('nav').forEach((nav,i)=>[...nav.children].forEach((b,j)=>{
  b.setAttribute('aria-pressed',config[i]===j);b.onclick=()=>{config[i]=j;options()}
 }))
 $('desc').textContent=(config[2]?(config[1]?'Stand side by side. Each player raises one hand. ':'Raise one hand. ')+'Tilt your wrist and swing to slice. Push forward to pierce. P1 holds a fist to pause. ': 'Swipe to slice. Tap a core to pierce. '+(config[1]?'One finger on each half. ':''))+'Strike when teal arcs appear. Gold shields take two hits.'
}
options()
function panel(next){
 sounds.quiet();fx?.reset();view.reset();freeze=0
 mode=next;menu.hidden=false;show('hud',false)
 window.prismHands(false,false)
 show('choices',next==='setup');show('score',next!=='setup');show('reset',next!=='setup')
 if(next==='setup'){options();$('launch').textContent='Start wave';return}
 $('score').textContent=(next==='pause'?'Paused':r.life?'Sector cleared':'Shield down')+' · '+r.points.slice(0,r.n).map((x,i)=>'P'+(i+1)+' '+x).join(' / ')
 $('desc').textContent=r.sent+' / '+r.total+' robots approached · '+r.life+' shields left'
 $('launch').textContent=next==='pause'?'Resume':r.life?'Next world':'Try again'
}
$('reset').onclick=()=>panel('setup')
window.prismBack=()=>{if(mode==='setup')return false;panel('setup');return true}
$('pause').onclick=()=>panel('pause')
$('launch').onclick=()=>{
 fx??=sparks($('sparks'))
 if(mode==='end'&&r.life)config[0]=1-config[0]
 if(mode!=='pause')r=match(config[1]+1,config[0])
 mode='play';menu.hidden=true;show('hud',true);ready=0;fist=0;until=0;time=performance.now()
 blades=Array.from({length:r.n},(_,i)=>sword(i,r.n))
 window.prismHands(true,!!config[2])
 sounds.ignite(r.n)
}
function move(b,x,y){
 b.goal={x:clamp(x),y:Math.min(.88,clamp(y))};b.seen=performance.now()
}
touch.onpointerdown=e=>{
 if(mode!=='play')return
 if(config[2]&&!ready){config[2]=0;window.prismHands(true,false)}
 const b=blades[+(r.n===2&&e.clientX>=innerWidth/2)]
 if(b.pointer!==null)return
 touch.setPointerCapture(e.pointerId);b.pointer=e.pointerId
 b.down={x:e.clientX,y:e.clientY,t:performance.now()}
}
touch.onpointermove=e=>{
 const b=blades.find(p=>p.pointer===e.pointerId)
 if(!b)return
 if(b.down){
  if(Math.hypot(e.clientX-b.down.x,e.clientY-b.down.y)<6)return
  b.down=null
 }
 move(b,e.clientX/innerWidth,e.clientY/innerHeight)
}
touch.onpointerup=e=>{
 const b=blades.find(p=>p.pointer===e.pointerId)
 if(b?.down&&performance.now()-b.down.t<400){
  move(b,e.clientX/innerWidth,e.clientY/innerHeight)
  thrust(b)
 }
 if(b){b.down=null;b.pointer=null}
}
touch.onlostpointercapture=e=>{for(const b of blades)if(b.pointer===e.pointerId)b.pointer=null}
window.addEventListener('palmfail',()=>{
 config[2]=0;window.prismHands(true,false);feedback='Camera unavailable · Drag to swing';until=performance.now()+5500
})
window.addEventListener('palms',({detail})=>{
 const t=performance.now()
 const remaining=detail.slice()
 for(const [i,b] of blades.entries()){
  const p=owner(remaining.filter(p=>r.n===1||!i&&p.x<.52||i&&p.x>.48),b.last,t)
  if(i===0){
   fist=p?.closed?fist||t:0
   if(fist&&t-fist>940)return panel('pause')
  }
  if(!p)continue
  b.last={...p,t};remaining.splice(remaining.indexOf(p),1)
  const mid=r.n===1?.5:i?.75:.25
  if(b.pointer===null){wrist(b,p,t);move(b,mid+(p.x-mid)*1.85,.5+(p.y-.5)*1.85)}
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')panel('pause')})
window.onkeydown=e=>{if(e.key==='Escape'&&mode==='play')panel('pause')}
function frame(t){
 requestAnimationFrame(frame)
 if(mode!=='play')return
 const dt=Math.min(.11,Math.max(0,(t-time)/1000));time=t
 for(const [i,b] of blades.entries()){
  advance(b,dt,innerWidth,innerHeight,t)
  sounds.motion(i,b,t)
 }
 const found=!config[2]||blades.every(b=>b.seen&&t-b.seen<600)
 if(found)ready+=dt
 else ready=0
 freeze=Math.max(0,freeze-dt)
 if(ready>=1.3&&!freeze)tick(r,dt,blades,(b,type,i)=>{
  view.effect(b,type,i)
  const missed=type==='miss'
  sounds.clash(b,type)
  if(!missed){
   fx.emit(b,i)
   const blade=blades[i]
   blade.kick=type==='shield'?.04:.017
   blade.omega*=.72
   freeze=type==='shield'?.052:.034
  }
  feedback=missed?'Shield −1':type==='shield'?'Armor broken · Strike again':'P'+(i+1)+(b.cut.pierce?' · Pierce':' · Slice')+' · '+r.streak+'×'
  until=t+550
 })
 view.draw(r,blades,dt);fx.draw(dt)
 $('points').textContent=r.points.slice(0,r.n).map((v,i)=>'P'+(i+1)+' '+v).join('  /  ')
 $('health').textContent='Wave '+Math.min(3,1+Math.floor(Math.max(0,r.sent-1)*3/r.total))+' · ◈ '+r.life
 const note=t<until?feedback:!found?(r.n===2?'Raise one hand each · Blue left, red right':'Raise one hand or drag to play'):ready<1.3?'Get ready':fist?'Hold to pause':''
 $('hint').textContent=note;show('hint',!!note)
 if(r.over)panel('end')
}
requestAnimationFrame(frame)
