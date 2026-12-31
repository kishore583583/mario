import {handSignal} from './tracking.js'
import {owner,aim,clamp} from './palm.js'
const $=s=>document.querySelector(s),root=$('#library'),arena=$('#prism'),key='birthyHands66'
const video=document.createElement('video')
video.muted=video.playsInline=true
let borrowed=false,duo=false,enabled=false,stream,task,running=false,epoch=0,last=0,prev,state={},game=false,lost=0,requested=false,vt=-1
try{enabled=sessionStorage.getItem(key)==='1'}catch{}
const dock=document.createElement('div'),dot=document.createElement('div')
dock.id='palmDock';dot.id='palmDot'
dock.innerHTML='<button id="palmBack">‹ Back</button><span role="status"></span><button id="palmOff">Hand off</button>'
document.body.append(dock,dot)
const msg=dock.querySelector('span')
const style=document.createElement('style')
style.textContent=`
#palmDock{position:fixed;bottom:max(8px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:2147483645;display:flex;align-items:center;background:#0c162df0;border:1px solid #ffffff44;border-radius:34px;padding:5px;box-shadow:0 4px 22px #0004;color:white;font:600 clamp(11px,1.45vw,16px) system-ui;text-align:center;max-width:98vw;width:max-content;gap:10px}
#palmDock span{max-width:45vw}#palmDock button{font:700 15px system-ui;background:#294263;border:none;color:white;border-radius:26px;padding:9px 15px;min-height:43px;white-space:nowrap}
#palmDot{pointer-events:none;position:fixed;z-index:2147483647;width:clamp(62px,7vw,104px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:100%;background:conic-gradient(#26ffd4 var(--a),#ffffffb0 0);box-shadow:0 0 0 2px #17294f88,0 0 22px #00caff88;display:grid;place-items:center}
#palmDot:before{content:'';width:82%;height:82%;background:#134280b5;border-radius:50%}
#palmDot:after{content:'';position:absolute;width:15%;height:15%;border-radius:50%;background:white}
#palmDot[hidden],#palmDock[hidden]{display:none!important}
[data-palm]{outline:4px solid #00edce!important;outline-offset:-4px}
body.remote #library .shelf,body.remote #menu:not(.browsing),body.remote .lobby-main,body.remote #lesson,body.remote #stop,body.remote #prismMenu{padding-bottom:90px!important}
`
document.head.append(style)
dock.hidden=dot.hidden=true
function visible(sel){return [...document.querySelectorAll(sel)].some(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')}
function browsing(){return !game&&visible('#menu,#lesson,#stop,#pauseBox,#finish,#prismMenu,#overlay button,#complete:not([hidden]) button')}
function clear(){
 dot.hidden=true
 document.querySelector('[data-palm]')?.removeAttribute('data-palm')
}
function release(){
 epoch++;if(!borrowed)stream?.getTracks().forEach(t=>t.stop());video.srcObject=stream=null;running=false;vt=-1;clear();prev=null;state={}
}
function choose(on){
 enabled=on;requested=false
 try{sessionStorage.setItem(key,on?'1':'0')}catch{}
 if(!on){release();task?.close();task=null}
 if($('#tvHands'))$('#tvHands').textContent=on?'Turn off hand cursor':'Enable P1 hand cursor'
 sync()
}
$('#palmOff').onclick=()=>choose(false)
$('#palmBack').onclick=()=>{
 const close=$('.lobby-modal:not(.hidden) .lobby-close')
 if(close)return close.click()
 if(arena&&window.prismBack?.())return
 if(!root&&visible('#lesson .back,#stop .back'))return document.querySelector('#lesson:not([hidden]) .back,#stop:not([hidden]) .back')?.click()
 if(!root)return location.assign('../../')
 if(!root.hidden){
  const search=root.querySelector('input')
  search.value='';root.querySelector('nav button').click();root.scrollTop=0
 }else if(visible('#backLibrary'))$('#backLibrary').click()
 else ($('#finishHome')||$('#trackingHome')||$('#home')||$('#quit')||$('#resume'))?.click()
}
if($('#tvHands'))$('#tvHands').onclick=()=>{$('#closeTVModal').click();choose(!enabled)}
async function model(){
 for(const host of ['https://cdn.jsdelivr.net/npm/','https://unpkg.com/']){
  const base=host+'@mediapipe/tasks-vision@0.10.21'
  try{
   const m=await import(base+'/vision_bundle.mjs')
   return await m.HandLandmarker.createFromOptions(await m.FilesetResolver.forVisionTasks(base+'/wasm'),{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},numHands:2,runningMode:'VIDEO',minHandDetectionConfidence:.42,minHandPresenceConfidence:.4})
  }catch{}
 }
 throw Error('tracking')
}
function fail(){
 release();requested=true;msg.textContent='Camera unavailable · Use touch'
 if(game)window.dispatchEvent(new Event('palmfail'))
 else{dock.hidden=false;$('#palmOff').textContent='Turn off'}
}
async function start(){
 const token=++epoch;running=true;msg.textContent='Starting front camera…'
 try{
  const active=$('#camera,#cam')?.srcObject
  borrowed=!!active?.active
  const str=borrowed?active:await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
  if(token!==epoch){str.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream=str;await video.play()
  if(token!==epoch)return
  if(!task){const m=await model();if(token!==epoch){m.close();return}task=m}
  last=performance.now();requestAnimationFrame(loop)
 }catch{if(token===epoch)fail()}
}
function sync(){
 const menu=enabled&&browsing()
 dock.hidden=!menu;document.body.classList.toggle('remote',menu)
 const want=!document.hidden&&(game&&arena.dataset.hand==='1'||menu)
 if(!want&&running)release()
 if(want&&!running&&!requested)start()
}
function loop(t){
 if(!running)return
 requestAnimationFrame(loop)
 if(t-last<42||!task)return
 if(stream?.getVideoTracks()[0]?.readyState==='ended')return fail()
 if(video.currentTime===vt){if(t-last>600)clear();if(t-last>6000)fail();return}
 vt=video.currentTime;last=t
 let points
 try{points=task.detectForVideo(video,t).landmarks.map(l=>{
  const aspect=video.videoWidth/video.videoHeight,p=handSignal(l,aspect)
  if(!p)return null
  const dx=(l[0].x-l[9].x)*aspect,dy=l[0].y-l[9].y
  return {x:p.x,y:p.y,closed:p.shape==='duck',tilt:Math.atan2(dx,Math.max(.012,dy)),span:Math.hypot(dx,dy)}
 }).filter(Boolean)}catch{return fail()}
 if(game){clear();window.dispatchEvent(new CustomEvent('palms',{detail:points}));return}
 const hand=owner(points,prev,t)
 if(!hand){clear();state={lock:state.lock,until:state.until};msg.textContent='P1 · Raise one hand on the left';lost=t;return}
 if(!prev||t-prev.t>=720)duo=points.length>1||hand.x<.34
 const k=prev&&t-prev.t<200?.44:1
 prev={x:(prev?.x||0)*(1-k)+hand.x*k,y:(prev?.y||0)*(1-k)+hand.y*k,t}
 const p={x:clamp(.5+(prev.x-(duo?.28:.5))*(duo?3.5:2.25)),y:clamp(.5+(prev.y-.5)*1.95),closed:hand.closed}
 const x=6+p.x*(innerWidth-12),y=6+p.y*(innerHeight-12)
 let el=document.elementFromPoint(x,y),target=el?.closest('button:not(:disabled),select,a[href],input[type=checkbox],[role=button]')
 clear()
 if(!dock.contains(el)&&(p.y<.055||p.y>.945)){
  for(let a=el;a;a=a.parentElement)if(a.scrollHeight>a.clientHeight+2&&/auto|scroll/.test(getComputedStyle(a).overflowY)){
   const old=a.scrollTop;a.scrollTop+=p.y<.5?-16:16
   if(old!==a.scrollTop){target=null;break}
  }
 }
 const f=aim(state,target,p,t)
 dot.hidden=false;dot.style.left=x+'px';dot.style.top=y+'px';dot.style.setProperty('--a',f*360+'deg')
 target?.setAttribute('data-palm','')
 msg.textContent='P1 · Fist or hold to select · Edges scroll'
 if(f===1){clear()
  if(target.tagName==='SELECT'){
   target.selectedIndex=(target.selectedIndex+1)%target.options.length
   target.dispatchEvent(new Event('change',{bubbles:true}))
  }else target.click()
  sync()}
}
document.addEventListener('click',()=>{if(enabled)queueMicrotask(sync)},true)
window.prismHands=(playing,hands)=>{game=playing;arena.dataset.hand=hands?'1':'0';requested=false;clear();state={until:performance.now()+700};sync()}
window.tvHands=()=>enabled
document.addEventListener('visibilitychange',sync)
window.addEventListener('pagehide',release)
window.addEventListener('pageshow',sync)
setInterval(sync,350)
choose(enabled)
