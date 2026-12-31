import {match,tick} from './match.js'
import {renderer} from './render.js'
import {clamp,owner} from '../../palm.js'
const $=id=>document.getElementById(id)
const view=renderer($('scene'),$('glow')),config=[0,0,+window.tvHands()]
let r,blades=[],mode='setup',time=0,ready=0,fist=0,audio,feedback='',until=0
const menu=$('prismMenu'),touch=$('glow')
const show=(name,b)=>$(name).hidden=!b
function sound(hz,end,length,volume=.07){
 if(!audio||audio.state!=='running')return
 const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
 o.type='triangle';o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+length)
 v.gain.value=volume;v.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(v).connect(audio.destination);o.start();o.stop(t+length)
}
function options(){
 document.querySelectorAll('nav').forEach((nav,i)=>[...nav.children].forEach((b,j)=>{
  b.setAttribute('aria-pressed',config[i]===j);b.onclick=()=>{config[i]=j;options()}
 }))
 $('desc').textContent=(config[2]?(config[1]?'Stand side by side. Each player raises one hand. ':'Raise one hand. ')+'Sweep to cut. P1 holds a fist to pause. ': 'Drag to swing. '+(config[1]?'One finger on each half. ':''))+'Slice robots when teal arcs appear. Gold shields take two hits.'
}
options()
function panel(next){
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
 try{audio??=new AudioContext();audio.resume()}catch{}
 if(mode==='end'&&r.life)config[0]=1-config[0]
 if(mode!=='pause')r=match(config[1]+1,config[0])
 mode='play';menu.hidden=true;show('hud',true);ready=0;fist=0;until=0;time=performance.now()
 blades=Array.from({length:r.n},(_,i)=>{
  const p={x:r.n===1?.5:i?.74:.26,y:.45}
  return {tip:p,goal:p,live:false,trail:[],seen:0,pointer:null}
 })
 window.prismHands(true,!!config[2])
 sound(280,800,.35)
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
 move(b,e.clientX/innerWidth,e.clientY/innerHeight)
}
touch.onpointermove=e=>{
 const b=blades.find(p=>p.pointer===e.pointerId)
 if(b)move(b,e.clientX/innerWidth,e.clientY/innerHeight)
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
  if(b.pointer===null)move(b,mid+(p.x-mid)*1.85,.5+(p.y-.5)*1.85)
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')panel('pause')})
window.onkeydown=e=>{if(e.key==='Escape'&&mode==='play')panel('pause')}
function frame(t){
 requestAnimationFrame(frame)
 if(mode!=='play')return
 const dt=Math.min(.11,Math.max(0,(t-time)/1000));time=t
 for(const [i,b] of blades.entries()){
  const dx=b.goal.x-b.tip.x,dy=b.goal.y-b.tip.y,k=1-Math.exp(-dt*32)
  b.old=b.tip;b.tip={x:b.tip.x+k*dx,y:b.tip.y+k*dy}
  b.sx=innerWidth/Math.min(innerWidth,innerHeight);b.sy=innerHeight/Math.min(innerWidth,innerHeight)
  b.base={x:b.tip.x+((i?1:-1)*.115-dx*.25)/b.sx,y:b.tip.y+.42/b.sy}
  b.live=t-b.seen<190&&Math.hypot(dx*b.sx,dy*b.sy)>.009
  if(b.live&&t-(b.whirr||0)>215){sound(290,65,.21,.035);b.whirr=t}
 }
 const found=!config[2]||blades.every(b=>b.seen&&t-b.seen<600)
 if(found)ready+=dt
 else ready=0
 if(ready>=1.3)tick(r,dt,blades,(b,type,i)=>{
  view.effect(b,type,i)
  const missed=type==='miss'
  sound(missed?120:type==='shield'?440:890,missed?28:105,.26,.13)
  feedback=missed?'Shield −1':type==='shield'?'Armor broken · Slice again':'P'+(i+1)+' · '+r.streak+'×'
  until=t+550
 })
 view.draw(r,blades,dt)
 $('points').textContent=r.points.slice(0,r.n).map((v,i)=>'P'+(i+1)+' '+v).join('  /  ')
 $('health').textContent='Wave '+Math.min(3,1+Math.floor(Math.max(0,r.sent-1)*3/r.total))+' · ◈ '+r.life
 const note=t<until?feedback:!found?(r.n===2?'Raise one hand each · Blue left, red right':'Raise one hand or drag to play'):ready<1.3?'Get ready':fist?'Hold to pause':''
 $('hint').textContent=note;show('hint',!!note)
 if(r.over)panel('end')
}
requestAnimationFrame(frame)
