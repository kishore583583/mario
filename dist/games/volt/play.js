import {match,step,guns,change} from './combat.js'
import {renderer} from './view.js'
import {unlock,mute,audio} from './sound.js'
import {sparks} from '../prism/sparks.js'
import {owner,clamp} from '../../palm.js'
const $=id=>document.getElementById(id),touch=$('glow'),menu=$('prismMenu')
const config=[0,0,+window.tvHands()],loadout=[0,3],pads=[$('left'),$('right')]
const view=renderer($('scene'),touch)
let r,mode='setup',fx,ready=0,time=0,muted=false,until=0,notice=''
function message(txt,ms=800){notice=txt;until=performance.now()+ms}
function label(btn,i,id,note){
 const gun=guns[id],title='P'+(i+1)+' · '+gun.name+'　↻'
 if(btn.dataset.note===title+note)return
 btn.dataset.note=title+note
 btn.style.setProperty('--neon',gun.color)
 btn.innerHTML=title+'<small>'+note+'</small>'
}
function options(){
 document.querySelectorAll('nav').forEach((nav,i)=>[...nav.children].forEach((b,j)=>{
  b.setAttribute('aria-pressed',config[i]===j);b.onclick=()=>{config[i]=j;options()}
 }))
 for(const [i,id] of loadout.entries()){
  const b=$('p'+(i+1))
  b.hidden=i>config[1]
  label(b,i,id,guns[id].trait+' · Tap to swap')
  b.onclick=()=>{loadout[i]=(id+1)%guns.length;options();audio('swap',{})}
 }
 $('desc').textContent=(config[2]?'Raise one hand each. Aim to auto-fire. Make a quick fist to swap. P1 holds a fist to pause. ':'Hold and drag to fire. Tap your weapon to switch. ')+(config[1]?'P1 left · P2 right. ':'')+'Stop three waves of drones.'
}
options()
document.addEventListener('pointerdown',unlock,{passive:true})
$('audio').onclick=()=>{muted=!muted;mute(muted);$('audio').textContent=muted?'Muted':'Sound'}
function panel(next){
 mode=next;menu.hidden=false;$('hud').hidden=true;fx?.reset();view.reset()
 window.prismHands(false,false)
 $('choices').hidden=$('armory').hidden=next!=='setup'
 $('score').hidden=$('reset').hidden=next==='setup'
 if(next==='setup'){options();$('launch').textContent='Start wave';return}
 $('score').textContent=(next==='pause'?'Paused':r.life?'Sector clear':'Shield down')+' · '+r.players.map(p=>'P'+(p.i+1)+' '+p.score).join(' / ')
 $('desc').textContent='Wave '+r.wave+' of 3 · '+r.life+' shields left'
 $('launch').textContent=next==='pause'?'Resume':r.life?'Next district':'Try again'
}
$('reset').onclick=()=>panel('setup')
window.prismBack=()=>{if(mode==='setup')return false;panel('setup');return true}
$('pause').onclick=()=>panel('pause')
$('launch').onclick=()=>{
 unlock();fx??=sparks($('sparks'))
 if(mode==='end'&&r.life)config[0]=1-config[0]
 if(mode!=='pause')r=match(config[1]+1,config[0],loadout)
 mode='play';menu.hidden=true;$('hud').hidden=false;ready=0;until=0;time=performance.now()
 for(const p of r.players)Object.assign(p,{down:false,tap:false,last:null,pointer:null,fist:0,seen:0})
 pads[1].hidden=r.n===1
 window.prismHands(true,!!config[2]);audio('start',{})
}
function swap(p,id){
 change(p,id);audio('swap',p)
 message('P'+(p.i+1)+' · '+guns[p.id].trait,620)
}
pads.forEach((b,i)=>b.onclick=()=>swap(r.players[i]))
function move(p,e){p.x=e.clientX/innerWidth;p.y=e.clientY/innerHeight}
touch.onpointerdown=e=>{
 if(mode!=='play')return
 if(config[2]){config[2]=0;window.prismHands(true,false);for(const p of r.players)p.down=false}
 const p=r.players[+(r.n===2&&e.clientX>=innerWidth/2)]
 if(p.pointer!==null)return
 touch.setPointerCapture(e.pointerId);p.pointer=e.pointerId;p.down=p.tap=true;move(p,e)
}
touch.onpointermove=e=>{
 const p=r.players.find(p=>p.pointer===e.pointerId)
 if(p)move(p,e)
}
touch.onpointerup=touch.onpointercancel=touch.onlostpointercapture=e=>{
 const p=r.players.find(p=>p.pointer===e.pointerId)
 if(p){p.pointer=null;p.down=false}
}
window.addEventListener('palmfail',()=>{
 config[2]=0;window.prismHands(true,false);for(const p of r.players)p.down=false
 message('Camera unavailable · Hold and drag to fire',4000)
})
window.addEventListener('palms',({detail})=>{
 if(mode!=='play'||!config[2])return
 const t=performance.now(),hands=detail.slice()
 for(const p of r.players){
  const h=owner(hands.filter(a=>r.n===1||(p.i?a.x>.48:a.x<.52)),p.last,t)
  if(!h){p.down=false;if(t-p.seen>240)p.fist=0;continue}
  hands.splice(hands.indexOf(h),1);p.last={...h,t};p.seen=t
  if(h.closed){
   p.fist||=t;p.down=false
   if(!p.i&&t-p.fist>980)return panel('pause')
  }else{
   if(p.fist&&t-p.fist>90&&t-p.fist<970)swap(p)
   p.fist=0;p.down=true
   const mid=r.n===1?.5:p.i?.75:.25
   p.x+=.55*(clamp(mid+(h.x-mid)*1.92)-p.x)
   p.y+=.55*(clamp(.5+(h.y-.5)*1.9)-p.y)
  }
 }
})
window.onkeydown=e=>{
 if(mode!=='play'||e.repeat)return
 if(e.key==='Escape')return panel('pause')
 if(e.code==='KeyQ'||e.code==='Space')swap(r.players[0])
 if(e.code==='KeyE'&&r.n===2)swap(r.players[1])
 if(/^[1-8]$/.test(e.key))swap(r.players[0],Number(e.key)-1)
}
document.onvisibilitychange=()=>{if(document.hidden&&mode==='play')panel('pause')}
function event(type,b){
 if(type==='wave')return message('Wave '+b+' / 3',1300)
 audio(type,b);view.effect(type,b)
 if(type==='kill'){fx.emit(b,b.player);if(b.boss)message('Warden destroyed');else if(r.combo%5===0)message(r.combo+'× streak')}
 if(type==='breach')message('Shield −'+(b.boss?4:1))
}
function frame(t){
 requestAnimationFrame(frame)
 if(mode!=='play')return
 const dt=Math.min(.10,Math.max(0,(t-time)/1000));time=t
 const found=!config[2]||r.players.every(p=>p.seen&&t-p.seen<550)
 ready=found?ready+dt:0
 const m=Math.min(innerWidth,innerHeight)
 if(ready>1)step(r,dt,innerWidth/m,innerHeight/m,event)
 view.draw(r,dt);fx.draw(dt)
 for(const p of r.players){
  const g=guns[p.id],reload=p.reload[p.id]
  label(pads[p.i],p.i,p.id,reload?'Charging…':p.ammo[p.id]+' / '+g.cap+' · Swap')
 }
 $('points').textContent=r.players.map(p=>'P'+(p.i+1)+' '+p.score).join(' / ')
 $('health').textContent='Wave '+r.wave+' · ◈ '+r.life
 const note=t<until?notice:!found?'Raise one hand each or tap to use touch':ready<1?'Get ready':r.players[0].fist?'Release to swap · Hold to pause':r.bots.some(b=>b.boss)?'WARDEN':''
 $('hint').hidden=!note;$('hint').textContent=note
}
requestAnimationFrame(frame)
