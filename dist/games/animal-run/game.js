import {controls} from '../play-controls.js?v=51'
import * as C from './camera.js?v=69'
import {build} from './world.js'
const $=s=>document.getElementById(s), names=['Fox','Tiger','Wolf','Lion','Horse','Zebra'],colors=['#83ffcf','#ff9db5','#ffdf79','#a6c6ff'],picks=[0,1,2,3]
let selected=0,n=2,state='menu',world,ctx,buffers={},distance=0,prev=0,drivers=[],mode,tracked=[],attempt=0
function menu(){
 n=+$('count').value;selected=Math.min(n-1,selected)
 $('team').style.setProperty('--n',n)
 $('team').innerHTML=picks.slice(0,n).map((p,i)=>'<button aria-pressed="'+(selected===i)+'" style="--c:'+colors[i]+'">P'+(i+1)+' · '+names[p]+'</button>').join('')
 Array.from($('team').children).forEach((b,i)=>b.onclick=()=>{selected=i;menu()})
 $('grid').innerHTML=names.map((a,i)=>'<button aria-pressed="'+(picks[selected]===i)+'"><img src="cards/'+a.toLowerCase()+'.png" alt="">'+a+'</button>').join('')
 Array.from($('grid').children).forEach((b,i)=>b.onclick=()=>{picks[selected]=i;selected=(selected+1)%n;menu()})
 $('go').textContent='Play'
}
const control=controls($('controlRow'),$('instructions'),value=>{
 if(value==='face')$('count').value='1'
 menu()
},true)
menu();$('count').onchange=()=>{
 if(control.mode==='face'&&$('count').value!=='1')control.choose('standing',false)
 menu()
};$('more').onclick=()=>{$('options').hidden=!$('options').hidden;if(!$('options').hidden)$('options').scrollIntoView()}
function sound(key){if(!buffers[key]||$('audio').selectedIndex)return;let a=ctx.createBufferSource();a.buffer=buffers[key];a.connect(ctx.destination);a.start()}
function leave(){lock?.release();attempt++;C.close();mode=false;state='menu';$('menu').hidden=false;$('play').hidden=$('cameraDock').hidden=true;$('go').disabled=false;world?.dispose();world=null;menu()}
$('exit').onclick=leave
function fail(e){leave();$('error').textContent=e.message+' · Retry or select Touch.'}
function cameraFailed(e,own){
 if(own!==attempt)return
 C.close();mode=false;tracked=Array(n).fill(true);$('preview').hidden=true;$('cameraRetry').hidden=false
 $('cameraStatus').textContent='Camera unavailable · Touch works'
}
async function connectCamera(own){
 mode=true;tracked=Array(n).fill(false)
 $('cameraDock').hidden=false;$('cameraDock').dataset.ready='false';$('preview').hidden=false;$('cameraRetry').hidden=true;$('tags').innerHTML=''
 $('cameraStatus').textContent='Starting front camera…'
 try{
  await C.open(n,()=>{if(own===attempt)$('cameraStatus').textContent='Finding players…'},control.mode)
  if(own===attempt)$('cameraStatus').textContent='Finding players…'
 }catch(e){cameraFailed(e,own)}
}
$('cameraRetry').onclick=()=>{if(state==='race'||state==='paused')connectCamera(attempt)}
$('go').onclick=async()=>{
 const own=++attempt;mode=control.mode!=='touch'
 $('go').disabled=true;$('go').textContent='Loading…';$('error').textContent=''
 try{
 ctx??=new AudioContext();ctx.resume();for(const key of ['jump','coin','hit','boost','clear'])if(!buffers[key])fetch(key+'.wav').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>buffers[key]=b).catch(()=>{})
 // Request selfie-camera permission from the Play tap immediately, in parallel with graphics.
 if(mode)connectCamera(own)
 else $('cameraDock').hidden=true
 const built=await build($('view'),picks.slice(0,n).map(i=>names[i].toLowerCase()),$('quality').selectedIndex,colors)
 if(own!==attempt){built.dispose();return}
 world=built;$('menu').hidden=true;start()
 }catch(e){if(own===attempt)fail(e)}
}
function start(){
 $('pauseBox').hidden=true;$('play').hidden=false;state='race';distance=0;prev=performance.now();tracked=Array(n).fill(!mode)
 drivers=Array.from({length:n},()=>({x:0,target:0,hold:0,duck:0,dash:0,cool:0,points:0,y:0,j:0,power:'',until:0,msg:'',flash:0}))
 $('hud').innerHTML='<div id="metres"></div>'+drivers.map((_,i)=>'<span style="color:'+colors[i]+'"></span>').join('')+'<button id="pause">Ⅱ</button>'
 $('pads').innerHTML=drivers.map((_,i)=>'<button style="--c:'+colors[i]+'">P'+(i+1)+' ↑</button>').join('')
 Array.from($('pads').children).forEach((b,i)=>bindPad(b,i))
 $('pause').onclick=pause;world.reset();world.resize()
 navigator.wakeLock?.request('screen').then(w=>{lock?.release();lock=w}).catch(()=>{})
}
let lock
$('exit').addEventListener('click',()=>lock?.release())
function jump(i){const d=drivers[i];if(state==='race'&&d&&d.duck<=0&&d.j<=0){d.j=.91;sound('jump')}}
function pause(){if(state!=='race')return;state='paused';$('pauseBox').hidden=false;$('summary').textContent='Paused · '+Math.floor(distance)+' m'}
$('resume').onclick=()=>{state='race';prev=performance.now();$('pauseBox').hidden=true}
$('again').onclick=start
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function act(i,k){
 const d=drivers[i]
 if(!d||state!=='race')return
 if(k==='pause')return pause()
 if(k==='jump')return jump(i)
 if(k==='duck'&&!d.j)d.duck=.88
 if(k==='left'||k==='right'){d.target=k==='left'?-.77:.77;d.hold=.78}
 if(k==='boost'&&!d.cool){d.dash=2.2;d.cool=9;sound('boost')}
}
function tick(d,dt){
 for(const k of ['hold','duck','dash','cool'])d[k]=Math.max(0,d[k]-dt)
 d.x+=((d.hold?d.target:0)-d.x)*Math.min(1,dt*15)
}
function bindPad(b,i){
 let origin
 b.innerHTML='P'+(i+1)+' ↑ <span>⚡</span>'
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);origin=[e.clientX,e.clientY,e.target!==b]}
 b.onpointercancel=()=>origin=null
 b.onpointerup=e=>{
 if(!origin)return
 const dx=e.clientX-origin[0],dy=e.clientY-origin[1]
 act(i,Math.max(Math.abs(dx),Math.abs(dy))<18?(origin[2]?'boost':'jump'):Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy>0?'duck':'jump')
 origin=null
 }
}
function toggle(){if(state==='paused')$('resume').click();else pause()}
addEventListener('keydown',e=>{
 if(e.repeat||!['race','paused'].includes(state))return
 if(['Escape','KeyP'].includes(e.code))return toggle()
 if(state!=='race')return
 const keys=[['KeyA','ArrowLeft','ArrowRight','ArrowDown','KeyQ'],['KeyF','KeyD','KeyG','KeyV','KeyR'],['KeyJ','KeyH','KeyK','KeyN','KeyU'],['KeyL','Comma','Period','Slash','KeyO']]
 if(['Space','ArrowUp'].includes(e.code)){e.preventDefault();return jump(0)}
 keys.forEach((row,i)=>{const k=row.indexOf(e.code);if(k>=0){e.preventDefault();act(i,['jump','left','right','duck','boost'][k])}})
})
// The full canvas supports independent simultaneous gestures in each player's lane.
const touches=new Map(),screenPad=$('view')
screenPad.onpointerdown=e=>{
 if(state!=='race')return
 const i=Math.max(0,Math.min(n-1,Math.floor(e.clientX*n/innerWidth)))
 screenPad.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,{i,x:e.clientX,y:e.clientY})
}
screenPad.onpointermove=e=>{
 const f=touches.get(e.pointerId)
 if(!f||f.used)return
 const x=e.clientX-f.x,y=e.clientY-f.y
 if(Math.max(Math.abs(x),Math.abs(y))<18)return
 f.used=true;act(f.i,Math.abs(x)>Math.abs(y)?x<0?'left':'right':y>0?'duck':'jump')
}
screenPad.onpointerup=e=>{
 const f=touches.get(e.pointerId)
 if(f&&!f.used)jump(f.i)
 touches.delete(e.pointerId)
}
screenPad.onpointercancel=e=>touches.delete(e.pointerId)
const pressed=[]
function gamepads(){
 if(!navigator.getGamepads)return
 Array.from(navigator.getGamepads()).filter(Boolean).slice(0,n).forEach((g,i)=>{
 const on=k=>g.buttons[k]?.pressed,old=pressed[i]||[]
 if(on(9)&&!old[9])toggle()
 if(on(0)&&!old[0])act(i,'jump')
 if(on(2)&&!old[2])act(i,'boost')
 if(on(1)||on(13)||g.axes[1]>.55)act(i,'duck')
 if(on(14)||g.axes[0]<-.38)act(i,'left')
 if(on(15)||g.axes[0]>.38)act(i,'right')
 pressed[i]=g.buttons.map(b=>b.pressed)
 })
}
function motion(t){
 let r
 try{r=C.read(t,control.mode!=='couch',!$('sense').selectedIndex)}
 catch(e){cameraFailed(e,attempt);return}
 if(!r)return
 $('tags').innerHTML=r.people.map((p,i)=>p.present===false||i>=n?'':'<b style="background:'+colors[i]+';left:'+100*p.x+'%;top:'+100*Math.max(.16,p.y-p.size*.75)+'%">'+(r.registered?'P'+(i+1):'•')+'</b>').join('')
 const count=r.registered?r.people.filter(p=>p.present).length:Math.min(n,r.detected)
 const ready=r.registered&&count>0
 $('cameraDock').dataset.ready=String(ready)
 $('cameraStatus').textContent=ready?'Camera · '+count+'/'+n:'Finding players · '+count+'/'+n
 tracked=r.registered?r.people.map(p=>p.present):Array(n).fill(false)
 if(r.registered){r.actions.forEach(([i,k])=>act(i,k));r.jumps.forEach(i=>{if(drivers[i])drivers[i].duck=0;jump(i)})}
}
function frame(t){
 requestAnimationFrame(frame)
 try{
 if(mode&&(state==='race'||state==='paused'))motion(t)
 if(state==='race'||state==='paused')gamepads()
 if(state!=='race')return
 const dt=Math.max(0,Math.min(.065,(t-prev)/1000));prev=t
 distance+=dt*([7,9,11][$('pace').selectedIndex]+Math.min(5,distance/270))
 drivers.forEach(d=>{tick(d,dt);d.j=Math.max(0,d.j-dt);d.y=Math.sin(d.j*Math.PI/.91)*2.35;if(distance>d.until)d.power=''})
 world.draw(distance,dt,drivers,$('weather').selectedIndex,(i,k)=>{
 let d=drivers[i],msg
 if(k==='coin'){let a=d.power==='2×'?20:10;d.points+=a;msg='+'+a;sound('coin')}
 else if(k==='block'||k==='gate'){if(d.dash>0||(k==='gate'?d.duck>0:d.y>.7)){d.points+=5;msg='+5';sound('clear')}else if(d.power==='Shield'){d.power='';msg='Saved';sound('boost')}else{d.points=Math.max(0,d.points-5);msg='−5';sound('hit')}}
 else{d.power=k;d.until=distance+65;msg=k;sound('boost')}
 d.msg=msg;d.flash=t+460
 })
 $('metres').textContent=Math.floor(distance)+' m'
 drivers.forEach((d,i)=>{$('hud').children[i+1].textContent='P'+(i+1)+'  '+d.points+' '+(!tracked[i]?'…':t<d.flash?d.msg:d.dash>0?'Rush':d.power||(d.cool>0?Math.ceil(d.cool)+'s':'⚡'))})
 $('notice').textContent=distance<12?(control.mode==='face'?'Tilt to steer · Tap to jump':mode?'Raise a hand · Touch also works':'Tap to jump · Swipe to steer or duck'):distance%250<9?Math.floor(distance/250)*250+' m!':''
 }catch(e){fail(e)}
}
requestAnimationFrame(frame)
addEventListener('resize',()=>world?.resize())
addEventListener('pagehide',()=>{if(state!=='menu'||mode||$('go').disabled)leave()})
